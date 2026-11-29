//-------------
// Variables
//-------------
let cards = [];
let teams =[];
let settings = {jokerMode:"one"};
let events = [];

//-------------
// Constants
//-------------

const MAX_CARDS_PER_ROUND = 2;
const SAVE_KEY = "duragri-game";

//-------------
// Functions
//-------------

function saveGame(){
    const state = {teams:teams, events:events, settings:settings};
    localStorage.setItem(SAVE_KEY,JSON.stringify(state));
}

function loadGame(){
    const text = localStorage.getItem(SAVE_KEY);
    if (text === null) {return null;}
    try{
        return JSON.parse(text);
    } catch (error){
        return null;
    }
}

function clearGame(){
    localStorage.removeItem(SAVE_KEY);
}

function newGame(){
    if (confirm("Abandonner la partie en cours ?")){
        clearGame();
        location.reload();
    }
}

async function loadCards(sort=true) {
    // Load cards
    const response = await fetch("data/cartes.json");
    const data = await response.json();

    // Optionnal sorting of cards by "id"
    if (sort){
    data.cartes.sort((a,b) => a.id - b.id);
    }
    return data;
}

function displayCards(cards){
    // Display the card titles
    const list = document.getElementById("cards-list");
    for (const card of cards) {
        const element = document.createElement("li");
        element.textContent = card.id + " - " + card.titre;
        list.appendChild(element);
    }
}

function renderTeamInputs() {
    // Read number of teams
    const count = Number(document.getElementById("team-count").value);
    // Do nothing if number is invalid
    if(count < 1 || Number.isNaN(count) || count > 10){return;}
    // Empty the zone for the names
    const container = document.getElementById("team-names");
    container.textContent = "";
    // Create a field per team
    for (let i = 1; i <= count; i++) {
        const input = document.createElement("input");
        input.type = "text";
        input.className = "team-name";
        input.value = "Équipe " + i;
        container.appendChild(input);
        container.appendChild(document.createElement("br"));
    }
}

function startGame() {
    // Reset teams list
    teams = [];
    events = [];
    // Create one team per field name
    for (const input of document.querySelectorAll(".team-name")) {
        let name = input.value.trim();
        if (name === "") {
            name = "Équipe " + (teams.length + 1);
        }
        teams.push({name:name, plays: []});
    }
    settings.jokerMode = document.getElementById("jokers-option").value;
    showGame();
}

function showGame(){
    fillTeamSelect();
    // Check joker option
    document.getElementById("joker-section").hidden = settings.jokerMode === "none";
    // Change the displayed section
    document.getElementById("setup").hidden = true;
    document.getElementById("game").hidden = false;
    // Display the list of teams
    const list = document.getElementById("teams-list");
    list.textContent = "";
    for (const team of teams) {
        const item = document.createElement("li");
        item.textContent = team.name;
        list.appendChild(item);
    }

    displayEvents();
    refresh();
}

function getCurrentTeam() {
    const index = Number(document.getElementById("team-select").value);
    return teams[index];
}

function refresh() {
    document.getElementById("message").textContent="";
    document.getElementById("joker-message").textContent="";
    const team = getCurrentTeam();
    document.getElementById("team-title").textContent= "Scores de " + team.name;
    displayScores(effectivePlays(team),cards);
    displayPlayed(team);
    fillCardSelect();
    fillJokerSelects();
    displayRanking();
    saveGame();
}

function fillEventSelect(){
    const eventCards = cards.filter(c => c.type === "atout" || c.type === "contrainte");
    const select = document.getElementById("event-select");
    select.textContent = "";
    for (const card of eventCards) {
        const option = document.createElement("option");
        option.value = card.id;
        option.textContent = card.id + " - "+ card.titre;
        select.appendChild(option);
    }
}

function effectivePlays(team) {
    const result =[...team.plays];
    for (const ev of events) {
        const card = cards.find(c => c.id === ev.id);
        // Team cards played until this round (included)
        const history = playedIds(team.plays.filter(p => p.round <= ev.round));
        if (canPlay(card,history,cards)){
            result.push(ev);
        }
    }
    return result;
}

function addEvent(){
    const select = document.getElementById("event-select");
    if (select.value === ""){return;}
    const id = Number(select.value);
    const round = Number(document.getElementById("event-round-select").value);

    const message = document.getElementById("event-message");
    message.textContent = "";
    if (events.some(ev => ev.round === round)){
        message.textContent = "Il y a déjà un événement pour ce tour";
        return;
    }

    events.push({id:id,round:round});
    displayEvents();
    refresh();
}

function displayEvents(){
    const list = document.getElementById("events-list");
    list.textContent = "";

    const sorted = [...events].sort((a, b) => a.round - b.round);
    for (const ev of sorted){
        const card = cards.find(c => c.id === ev.id);
        const item = document.createElement("li");
        item.textContent = "Tour " + ev.round + " : " + card.id + " - " + card.titre;
        if (card.effet_special !== undefined){
            item.textContent += " - " + card.effet_special;
        }
        item.title = card.definition;
        list.appendChild(item);
    }
}

function displayPlayed(team){
    const list = document.getElementById("played-list");
    list.textContent = "";

    const sorted = [...team.plays].sort((a,b) => a.round - b.round);

    for (const play of sorted){
        const card = cards.find(c=>c.id===play.id);
        const item = document.createElement("li");
        item.textContent = "Tour " + play.round + " : " + card.id + " - " + card.titre;
        if (play.copyOf !== undefined){
            const copied = cards.find(c=>c.id===play.copyOf);
            item.textContent += " (copie de " + copied.id + " - " + copied.titre + ")";
        }
        list.appendChild(item);
    }
}

function undoCard(){
    const team = getCurrentTeam();
    team.plays.pop();
    refresh();
}

function undoEvent(){
    events.pop();
    document.getElementById("event-message").textContent="";
    displayEvents();
    refresh();
}

function addRow(tbody,values) {
    const row = document.createElement("tr");
    for (const value of values) {
        const cell = document.createElement("td");
        cell.textContent = value;
        row.appendChild(cell);
    }
    tbody.appendChild(row);
}

function displayScores(plays,cards){
    // 1. Obtain list of scores
    const list = scoresByRound(plays,cards);
    // 2. 
    const tbody = document.getElementById("scores-body");
    tbody.textContent = "";
    // 3.
    for (let i=0; i < list.length; i++) {
        const moment = i ===0 ? "Départ" : "Tour " + i;
        addRow(tbody,[
            moment,
            list[i].environnement,
            list[i].social,
            list[i].economique,
            finalScore(list[i]).toFixed(2)
        ]);
    }
}

function displayRanking(){
    // One result per team
    const results = teams.map(team => {
        const list = scoresByRound(effectivePlays(team),cards);
        const last = list[list.length-1];
        return {name:team.name, scores:last, total:finalScore(last)};
    });

    // Sort by score
    results.sort((a,b)=>b.total-a.total);

    // Fill the table
    const tbody = document.getElementById("ranking-body");
    tbody.textContent = "";
    for (let i = 0; i <results.length; i++){
        addRow(tbody,[
            i+1,
            results[i].name,
            results[i].scores.environnement,
            results[i].scores.social,
            results[i].scores.economique,
            results[i].total.toFixed(2)
        ]);
    }
}

function fillTeamSelect() {
    const select = document.getElementById("team-select");
    select.textContent = "";
    for (let i = 0; i < teams.length; i++) {
        const option = document.createElement("option");
        option.value = i;
        option.textContent = teams[i].name;
        select.appendChild(option);
    }
}

function fillCardSelect(){
    // IDs of played cards
    const team = getCurrentTeam();
    const history = playedIds(team.plays);
    // Still playable "action" cards
    const playable = cards.filter(c => c.type === "action" && canPlay(c,history,cards));

    // Fill selectable list
    const select = document.getElementById("card-select");
    select.textContent="";
    for (const card of playable){
        const option = document.createElement("option");
        option.value = card.id;
        option.textContent = card.id + " - "+ card.titre;
        select.appendChild(option);
    }
}

function fillJokerSelects(){
    const team = getCurrentTeam();
    const history = playedIds(team.plays);

    // Jokers that can still be played by the team
    const jokers = cards.filter(c =>
        c.type === "joker" &&
        (settings.jokerMode === "unlimited" || !history.includes(c.id)) &&
        canPlay(c, history, cards)
    );

    const jokerSelect = document.getElementById("joker-select");
    jokerSelect.textContent = "";
    for (const joker of jokers){
        const option = document.createElement("option");
        option.value = joker.id;
        option.textContent = joker.id + " - " + joker.titre;
        jokerSelect.appendChild(option);
    }

    // Others teams
    const sourceSelect = document.getElementById("source-team-select");
    sourceSelect.textContent = "";
    for (let i = 0; i< teams.length;i++){
        if (teams[i] !== team){
            const option = document.createElement("option");
            option.value = i;
            option.textContent = teams[i].name;
            sourceSelect.appendChild(option);
        }
    }

    // Duplicable cards
    fillCopySelect();
}

function fillCopySelect(){
    const copySelect = document.getElementById("copy-select");
    copySelect.textContent = "";

    const jokerValue = document.getElementById("joker-select").value;
    const sourceValue = document.getElementById("source-team-select").value;
    if (jokerValue === "" || sourceValue === "") {return;}

    const joker = cards.find(c => c.id === Number(jokerValue));
    const source = teams[Number(sourceValue)];
    const history = playedIds(getCurrentTeam().plays);
    const round = Number(document.getElementById("round-select").value);
    const sourceIds = source.plays.filter(p => p.round < round).map(p => p.id);

    // Action cards of the same dimension than the joker, played by the copied team, and that the team can play
    const copyable = cards.filter(c=>
        c.type === "action" &&
        c.dimension === joker.dimension &&
        sourceIds.includes(c.id) &&
        canPlay(c,history,cards)
    );

    for (const card of copyable){
        const option = document.createElement("option");
        option.value = card.id;
        option.textContent = card.id + " - " + card.titre;
        copySelect.appendChild(option);
    }
}

function playJoker() {
    const team = getCurrentTeam();
    const jokerValue = document.getElementById("joker-select").value;
    const copyValue = document.getElementById("copy-select").value;
    const round = Number(document.getElementById("round-select").value);

    const message = document.getElementById("joker-message");
    message.textContent = "";
    if (jokerValue === "" || copyValue ==="") {
        message.textContent = "Choisissez un joker, une équipe et une carte à copier";
        return;
    }
    if (isRoundFull(team,round)){
        message.textContent = "Maximum " + MAX_CARDS_PER_ROUND + " cartes par tour";
        return;
    }

    team.plays.push({id: Number(jokerValue), round:round, copyOf:Number(copyValue)});
    refresh();
}

function playCard(){
    const team = getCurrentTeam();
    // Prevent error if there is not playable card left
    const select = document.getElementById("card-select");
    if (select.value === ""){return;}
    // Retrieve played card and round
    const id = Number(select.value);
    const round = Number(document.getElementById("round-select").value);

    // Check number of cards played in this round
    const message = document.getElementById("message");
    message.textContent = "";
    if (isRoundFull(team,round)){
        message.textContent = "Maximum " + MAX_CARDS_PER_ROUND + " cartes par tour";
        return;
    }
    
    // Add played card to the list of already played cards
    team.plays.push({id:id,round:round});

    // Refresh
    refresh();
}



function isRoundFull(team, round) {
    return team.plays.filter(p => p.round === round).length >= MAX_CARDS_PER_ROUND;
}

function resetGame(){
    for (const team of teams){
        team.plays = [];
    }
    events = [];
    document.getElementById("message").textContent="";
    document.getElementById("event-message").textContent = "";
    displayEvents();
    refresh();
}

async function start() {
    // Load and display the card titles
    const data = await loadCards();
    cards = data.cartes;
    fillEventSelect();
    
    document.getElementById("team-select").addEventListener("change",refresh);
    document.getElementById("play-button").addEventListener("click",playCard);
    document.getElementById("reset-button").addEventListener("click",resetGame);
    document.getElementById("event-button").addEventListener("click",addEvent);
    document.getElementById("team-count").addEventListener("input", renderTeamInputs);
    document.getElementById("start-button").addEventListener("click", startGame);
    document.getElementById("undo-button").addEventListener("click",undoCard);
    document.getElementById("undo-event-button").addEventListener("click",undoEvent);
    document.getElementById("joker-button").addEventListener("click", playJoker);
    document.getElementById("joker-select").addEventListener("change", fillCopySelect);
    document.getElementById("source-team-select").addEventListener("change", fillCopySelect);
    document.getElementById("round-select").addEventListener("change", fillCopySelect);
    document.getElementById("new-game-button").addEventListener("click",newGame);

    renderTeamInputs();
    displayCards(cards);

    const saved = loadGame();
    if (saved !== null){
        try{
            teams = saved.teams;
            events = saved.events;
            settings = saved.settings;
            showGame();
        } catch (error) {
            console.error(error);
            clearGame();
            location.reload();
        }
    }
}


//-------------
// Content
//-------------
start();
