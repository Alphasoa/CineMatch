import './style.css';

const TMDB_IMAGE_BASE_URL = 'https://image.tmdb.org/t/p/w500'; 

function getPosterUrl(path: string | null | undefined): string {
    // Utilisation d'un service de placeholder très fiable comme alternative
    if (!path) return 'https://place-hold.it/200x300/666/fff?text=No+Poster';
    return `${TMDB_IMAGE_BASE_URL}${path}`;
}

// URL de base de mon API NestJS
const API_BASE_URL = 'http://localhost:3000/api';

// État local de l'application
interface GameState {
    code: string | null;
    currentStep: number;
    requiredSteps: number;
    media: any | null;
    sessionId: string | null; // L'ID MongoDB interne 
}

let gameState: GameState = {
    code: null,
    currentStep: 0,
    requiredSteps: 10,
    media: null,
    sessionId: null,
};

const appElement = document.querySelector<HTMLDivElement>('#app')!;

/**
 * Crée une nouvelle session de jeu.
 */
async function createSession() {
    try {
        appElement.innerHTML = '<h2>Création de session...</h2>';

        // Requête POST pour créer la session
        const response = await fetch(`${API_BASE_URL}/sessions`, {
            method: 'POST',
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const sessionData = await response.json();
        // Initialisation de l'état du jeu
        gameState.code = sessionData.code;
        gameState.currentStep = sessionData.currentStep;
        gameState.requiredSteps = sessionData.requiredSteps;
        gameState.sessionId = sessionData._id;

        gameState.media = sessionData.media; 
        console.log(gameState)
        
        renderGameView(); // Affiche la vue du jeu avec les vraies données
        
    } catch (error) {
        console.error("Erreur lors de la création de session:", error);
        appElement.innerHTML = `<h2>Erreur</h2><p>Impossible de créer la session. (Vérifiez la console et le backend)</p>`;
    }
}


async function sendVote(action: 'like' | 'dislike') {
    if (!gameState.code || !gameState.media) return;

    try {
        // Préparation du DTO de vote
        const voteBody = {
            userId: 'frontend_user_' + Math.random().toString(36).substring(2, 5),
            tmdbId: gameState.media.tmdbId,
            action: action,
            
            sessionId: gameState.sessionId,
        };

        const response = await fetch(`${API_BASE_URL}/sessions/${gameState.code}/swipe`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(voteBody),
        });

        const result = await response.json();
        
        if (!response.ok) {
            // Afficher l'erreur du backend (ex: vote en double)
            throw new Error(result.message || `Erreur HTTP: ${response.status}`);
        }

        if (result.step === gameState.requiredSteps + 1) {
            // Recommandation finale
            renderFinalRecommendation(result.recommendation);
        } else {
            // Avance à l'étape suivante
            gameState.currentStep = result.step;
            gameState.media = result.media; // Le service retourne le média suivant
            renderGameView();
        }
        
    } catch (error) {
        console.error("Erreur lors de l'envoi du vote:", error);
        alert("Erreur lors du vote. Consultez la console.");
    }
}



/**
 * Rend l'interface de démarrage/jonction de session.
 */
function renderLobby() {
    appElement.innerHTML = `
        <h1>CineMatch</h1>
        <p>Trouvez le film ou la série parfaite à regarder avec vos amis.</p>
        <div class="card">
            <button id="create-btn" type="button">Créer une nouvelle session</button>
        </div>
        `;
    
    document.querySelector('#create-btn')!.addEventListener('click', createSession);
}

/**
 * Rend l'interface de vote (le cœur de l'application).
 */

function renderGameView() {
    if (!gameState.media) return renderLobby();

      const genresList = gameState.media.genres ? gameState.media.genres.join(', ') : 'Non spécifié';
      console.log('genrelist :',genresList)
    // 1. INJECTION DU NOUVEL HTML DANS LE DOM
    appElement.innerHTML = `
        <div class="header-info">
            <h2>Session Code: ${gameState.code}</h2>
            <p>Étape ${gameState.currentStep} sur ${gameState.requiredSteps}</p>
        </div>
        
        <div class="media-card">
          <img src="${getPosterUrl(gameState.media.posterPath)}" alt="${gameState.media.title}" class="poster-img"/>
          <h3>${gameState.media.title}</h3>            
          <p>${gameState.media.overView}</p>
          <p class="genres">Genre(s) : ${genresList}</p>
          <small>ID TMDB: ${gameState.media.tmdbId}</small>
        </div>
        
        <div class="vote-controls">
            <button id="dislike-btn" type="button" class="dislike-btn">❌ Je n'aime pas</button>
            <button id="like-btn" type="button" class="like-btn">✅ J'aime</button>
        </div>
    `;
    
    document.querySelector('#like-btn')!.addEventListener('click', () => sendVote('like'));
    document.querySelector('#dislike-btn')!.addEventListener('click', () => sendVote('dislike'));
}


/**

 * @param recommendation 
 */
function renderFinalRecommendation(recommendation: any) {
      
    const genresList = recommendation.genres ? recommendation.genres.join(', ') : 'Non spécifié';

    appElement.innerHTML = `
        <h1>Félicitations !</h1>
        <h2>Votre recommandation finale est :</h2>
        <div class="media-card final-result">
          <img src="${getPosterUrl(recommendation.posterPath)}" alt="${recommendation.title}" class="poster-img"/>
          <h3>${recommendation.title}</h3>
          <p>${recommendation.overView}</p>
          <p class="genres">Genre(s): ${genresList}</p> 
        </div>
        <button onclick="window.location.reload()">Recommencer</button>
    `;
}

// Initialisation de l'application
renderLobby();