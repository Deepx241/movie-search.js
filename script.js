// ==========================================
// CineScope Movie Search App
// ==========================================

// 1. SELECT HTML ELEMENTS

const searchForm = document.querySelector("#search-form");
const searchInput = document.querySelector("#search-input");

const resultsContainer = document.querySelector("#results");
const message = document.querySelector("#message");
const loading = document.querySelector("#loading");

const resultMeta = document.querySelector("#result-meta");
const sectionTitle = document.querySelector("#section-title");

const discoverTab = document.querySelector("#discover-tab");
const favoritesTab = document.querySelector("#favorites-tab");
const favoriteCount = document.querySelector("#favorite-count");

const modal = document.querySelector("#details-modal");
const modalContent = document.querySelector("#modal-content");
const closeModalButton = document.querySelector("#close-modal");


// 2. APP DATA

// Enter ONLY your API key 
const API_KEY = "enter api key";

let currentMovies = [];
let showingFavorites = false;

let favorites = [];

try {
    favorites =
        JSON.parse(localStorage.getItem("cinescope-favorites")) || [];
} catch (error) {
    console.error("Could not read saved favourites:", error);
    favorites = [];
}

updateFavoriteCount();
showWelcomeMessage();


// 3. SEARCH FORM EVENT

searchForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    const searchTerm = searchInput.value.trim();

    if (searchTerm === "") {
        showMessage(
            "Enter a title to search",
            "Type a movie or series name."
        );
        return;
    }

    if (
        API_KEY === "YOUR_OMDB_API_KEY" ||
        API_KEY.trim() === ""
    ) {
        showMessage(
            "Add your OMDb API key",
            "Replace YOUR_OMDB_API_KEY with your actual API key.",
            true
        );
        return;
    }

    await searchMovies(searchTerm);
});


// 4. SEARCH MOVIES USING OMDb API

async function searchMovies(searchTerm) {

    setLoading(true);

    resultsContainer.innerHTML = "";
    message.classList.add("hidden");

    resultMeta.textContent = "Searching...";

    try {

        const url =
            `https://www.omdbapi.com/?apikey=${API_KEY}&s=${encodeURIComponent(searchTerm)}`;

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("The request failed. Please try again.");
        }

        const data = await response.json();

        if (data.Response === "False") {
            throw new Error(data.Error || "No titles found.");
        }

        currentMovies = data.Search || [];

        showingFavorites = false;

        setActiveTab("discover");

        renderMovies(currentMovies);

        sectionTitle.textContent = `Results for "${searchTerm}"`;

        resultMeta.textContent =
            `${data.totalResults || currentMovies.length} titles found`;

    } catch (error) {

        currentMovies = [];

        resultsContainer.innerHTML = "";

        showMessage(
            "Something went wrong",
            error.message,
            true
        );

        resultMeta.textContent = "No results";

    } finally {

        setLoading(false);

    }
}


// 5. RENDER MOVIE CARDS

function renderMovies(movies) {

    resultsContainer.innerHTML = "";

    if (!movies || movies.length === 0) {

        showMessage(
            showingFavorites
                ? "Your watchlist is empty"
                : "No titles to display",

            showingFavorites
                ? "Search for a title and tap the heart to save it."
                : "Try searching for another movie or series."
        );

        return;
    }

    message.classList.add("hidden");

    movies.forEach((movie) => {

        const isFavorite = favorites.some(
            (item) => item.imdbID === movie.imdbID
        );

        const poster =
            movie.Poster && movie.Poster !== "N/A"

                ? `<img
                    src="${escapeHTML(movie.Poster)}"
                    alt="${escapeHTML(movie.Title)} poster"
                    loading="lazy"
                   >`

                : `<div class="poster-placeholder">✦</div>`;

        const card = document.createElement("article");

        card.className = "movie-card";

        card.innerHTML = `

            <div class="poster-wrap">

                ${poster}

                <span class="type-pill">
                    ${escapeHTML(movie.Type || "title")}
                </span>

                <button
                    class="favorite-button ${isFavorite ? "saved" : ""}"
                    data-favorite="${escapeHTML(movie.imdbID)}"
                    type="button"
                    aria-label="${isFavorite ? "Remove from" : "Add to"} watchlist"
                >
                    ${isFavorite ? "♥" : "♡"}
                </button>

            </div>

            <div class="movie-info">

                <button
                    class="movie-title"
                    data-details="${escapeHTML(movie.imdbID)}"
                    type="button"
                >
                    ${escapeHTML(movie.Title)}
                </button>

                <p class="movie-year">
                    ${escapeHTML(movie.Year || "Year unavailable")}
                </p>

            </div>

        `;

        resultsContainer.appendChild(card);

    });

}


// 6. EVENT DELEGATION FOR MOVIE CARDS

resultsContainer.addEventListener("click", (event) => {

    const favoriteButton =
        event.target.closest("[data-favorite]");

    const detailsButton =
        event.target.closest("[data-details]");

    if (favoriteButton) {

        toggleFavorite(favoriteButton.dataset.favorite);

        return;
    }

    if (detailsButton) {

        openMovieDetails(detailsButton.dataset.details);

    }

});


// 7. ADD OR REMOVE FAVOURITES

function toggleFavorite(imdbID) {

    const alreadySaved = favorites.some(
        (movie) => movie.imdbID === imdbID
    );

    if (alreadySaved) {

        favorites = favorites.filter(
            (movie) => movie.imdbID !== imdbID
        );

    } else {

        const movie = currentMovies.find(
            (item) => item.imdbID === imdbID
        );

        if (movie) {
            favorites.push(movie);
        }

    }

    localStorage.setItem(
        "cinescope-favorites",
        JSON.stringify(favorites)
    );

    updateFavoriteCount();

    if (showingFavorites) {

        renderMovies(favorites);

        resultMeta.textContent =
            `${favorites.length} saved titles`;

    } else {

        renderMovies(currentMovies);

    }

}


// 8. UPDATE WATCHLIST COUNT

function updateFavoriteCount() {

    favoriteCount.textContent = favorites.length;

}


// 9. FETCH FULL MOVIE DETAILS

async function openMovieDetails(imdbID) {

    modal.classList.remove("hidden");

    modalContent.textContent = "Loading title details...";

    try {

        // Use the IMDb ID of the movie clicked by the user.

        const url =
            `https://www.omdbapi.com/?apikey=${API_KEY}&i=${encodeURIComponent(imdbID)}&plot=full`;

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("Unable to load title details.");
        }

        const movie = await response.json();

        if (movie.Response === "False") {
            throw new Error(movie.Error || "Details not available.");
        }

        const poster =
            movie.Poster && movie.Poster !== "N/A"

                ? `<img
                    class="modal-poster"
                    src="${escapeHTML(movie.Poster)}"
                    alt="${escapeHTML(movie.Title)} poster"
                   >`

                : `<div class="poster-placeholder modal-poster">✦</div>`;

        const isFavorite = favorites.some(
            (item) => item.imdbID === movie.imdbID
        );

        modalContent.innerHTML = `

            <div class="modal-layout">

                <div>
                    ${poster}
                </div>

                <div class="modal-copy">

                    <p class="modal-kicker">
                        ${escapeHTML(movie.Type || "Title")} details
                    </p>

                    <h2 id="modal-title">
                        ${escapeHTML(movie.Title)}
                    </h2>

                    <p class="modal-meta">

                        ${escapeHTML(movie.Year || "Year N/A")}
                        ·
                        ${escapeHTML(movie.Runtime || "Runtime N/A")}
                        ·
                        ${escapeHTML(movie.Rated || "Not rated")}

                    </p>

                    <p class="modal-plot">
                        ${escapeHTML(movie.Plot || "No plot summary is available.")}
                    </p>

                    <div class="detail-item">
                        <strong>Genre:</strong>
                        ${escapeHTML(movie.Genre || "N/A")}
                    </div>

                    <div class="detail-item">
                        <strong>IMDb Rating:</strong>
                        ${escapeHTML(movie.imdbRating || "N/A")}
                    </div>

                    <div class="detail-item">
                        <strong>Director:</strong>
                        ${escapeHTML(movie.Director || "N/A")}
                    </div>

                    <div class="detail-item">
                        <strong>Cast:</strong>
                        ${escapeHTML(movie.Actors || "N/A")}
                    </div>

                    <button
                        class="modal-favorite"
                        id="modal-favorite"
                        type="button"
                    >
                        ${isFavorite
                            ? "♥ Remove from watchlist"
                            : "♡ Add to watchlist"}
                    </button>

                </div>

            </div>

        `;

        document
            .querySelector("#modal-favorite")
            .addEventListener("click", () => {

                toggleFavorite(movie.imdbID);

                const saved = favorites.some(
                    (item) => item.imdbID === movie.imdbID
                );

                document.querySelector("#modal-favorite").textContent =
                    saved
                        ? "♥ Remove from watchlist"
                        : "♡ Add to watchlist";

            });

    } catch (error) {

        modalContent.textContent = error.message;

    }

}


// 10. DISCOVER AND WATCHLIST TABS

discoverTab.addEventListener("click", () => {

    showingFavorites = false;

    setActiveTab("discover");

    sectionTitle.textContent = "Your discovery space";

    resultMeta.textContent =
        `${currentMovies.length} search results`;

    renderMovies(currentMovies);

});


favoritesTab.addEventListener("click", () => {

    showingFavorites = true;

    setActiveTab("favorites");

    sectionTitle.textContent = "My watchlist";

    resultMeta.textContent =
        `${favorites.length} saved titles`;

    renderMovies(favorites);

});


function setActiveTab(tab) {

    discoverTab.classList.toggle(
        "active",
        tab === "discover"
    );

    favoritesTab.classList.toggle(
        "active",
        tab === "favorites"
    );

}


// 11. CLOSE DETAILS MODAL

closeModalButton.addEventListener("click", closeModal);

modal.addEventListener("click", (event) => {

    if (event.target.matches("[data-close-modal]")) {
        closeModal();
    }

});

document.addEventListener("keydown", (event) => {

    if (event.key === "Escape") {
        closeModal();
    }

});


function closeModal() {

    modal.classList.add("hidden");

}


// 12. UI HELPER FUNCTIONS

function setLoading(isLoading) {

    loading.classList.toggle("hidden", !isLoading);

}


function showMessage(title, description, isError = false) {

    message.classList.remove("hidden");

    message.innerHTML = `

        <h3>${escapeHTML(title)}</h3>

        <p>${escapeHTML(description)}</p>

    `;

    message.classList.toggle("error-text", isError);

}


function showWelcomeMessage() {

    showMessage(
        "What are you in the mood for?",
        "Search for a title above and your results will appear here."
    );

}


// 13. ESCAPE HTML

function escapeHTML(value) {

    return String(value).replace(/[&<>"']/g, (character) => {

        const replacements = {

            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"

        };

        return replacements[character];

    });

}