// ==========================================
// RECIPEFINDER
// Integración con TheMealDB API
// Proyecto académico EBC
// ==========================================

"use strict";

// Configuración de la API

const API = "https://www.themealdb.com/api/json/v1/1/";

const page = document.body.dataset.page;
const params = new URLSearchParams(window.location.search);

const cards = document.getElementById("cards");
const status = document.getElementById("status");

const STORAGE_KEY = "recipefinder_favorites";

// Traducción de categorías

const categories = {
    Beef: "Carne de res",
    Breakfast: "Desayunos",
    Chicken: "Pollo",
    Dessert: "Postres",
    Goat: "Carne de cabra",
    Lamb: "Cordero",
    Miscellaneous: "Variados",
    Pasta: "Pastas",
    Pork: "Cerdo",
    Seafood: "Pescados y mariscos",
    Side: "Guarniciones",
    Starter: "Entradas",
    Vegan: "Vegano",
    Vegetarian: "Vegetariano"
};

function translateCategory(name) {
    return categories[name] || name || "Receta";
}

// Proteger el contenido recibido desde la API

function escapeHTML(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

// Validar direcciones de imágenes

function safeImage(value) {
    try {
        const url = new URL(value);

        if (url.protocol === "https:") {
            return escapeHTML(url.href);
        }
    } catch (error) {
        console.warn("Imagen no disponible");
    }

    return "";
}

// Mostrar mensajes de estado

function showStatus(message = "") {
    if (status) {
        status.textContent = message;
    }
}

// Consultar la API

async function getData(endpoint) {

    const response = await fetch(API + endpoint);

    if (!response.ok) {
        throw new Error("No fue posible consultar la API.");
    }

    return await response.json();
}

// ==========================================
// FAVORITOS
// ==========================================

function getFavorites() {
    try {
        const data = JSON.parse(
            localStorage.getItem(STORAGE_KEY) || "[]"
        );

        return Array.isArray(data) ? data : [];

    } catch (error) {
        return [];
    }
}

function isFavorite(id) {
    return getFavorites().some(
        meal => meal.idMeal === id
    );
}

function toggleFavorite(meal) {

    let favorites = getFavorites();

    if (isFavorite(meal.idMeal)) {

        favorites = favorites.filter(
            item => item.idMeal !== meal.idMeal
        );

    } else {

        favorites.push({
            idMeal: meal.idMeal,
            strMeal: meal.strMeal,
            strMealThumb: meal.strMealThumb,
            strCategory: meal.strCategory
        });

    }

    try {

        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(favorites)
        );

    } catch (error) {

        showStatus(
            "No fue posible guardar la receta en este navegador."
        );

        return false;
    }

    return true;
}

// ==========================================
// TARJETAS DE RECETAS
// ==========================================

function renderMeals(meals) {

    if (!cards) return;

    cards.innerHTML = "";

    if (!meals || meals.length === 0) {

        cards.innerHTML = `
            <div class="col-12">
                <div class="empty-state">
                    <h3>No encontramos recetas</h3>
                    <p>Intenta buscar otro platillo.</p>
                    <a href="categorias.html"
                       class="btn btn-success">
                        Explorar categorías
                    </a>
                </div>
            </div>
        `;

        return;
    }

    meals.forEach(meal => {

        const column = document.createElement("div");

        column.className = "col-12 col-sm-6 col-lg-4";

        const saved = isFavorite(meal.idMeal);

        column.innerHTML = `
            <article class="card recipe-card h-100">

                <img
                    src="${safeImage(meal.strMealThumb)}"
                    class="card-img-top"
                    alt="${escapeHTML(meal.strMeal)}"
                    loading="lazy">

                <div class="card-body d-flex flex-column">

                    <span class="badge align-self-start mb-3">
                        ${escapeHTML(
                            translateCategory(meal.strCategory)
                        )}
                    </span>

                    <h3 class="card-title">
                        ${escapeHTML(meal.strMeal)}
                    </h3>

                    <div class="d-flex gap-2 mt-auto">

                        <a
                            href="receta.html?id=${encodeURIComponent(meal.idMeal)}"
                            class="btn btn-success flex-grow-1">
                            Ver receta
                        </a>

                        <button
                            type="button"
                            class="favorite-btn ${saved ? "active" : ""}"
                            aria-label="Guardar o eliminar favorito"
                            aria-pressed="${saved}">
                            ${saved ? "♥️" : "♡"}
                        </button>

                    </div>

                </div>

            </article>
        `;

        const button = column.querySelector(".favorite-btn");

        button.addEventListener("click", () => {

            if (!toggleFavorite(meal)) return;

            if (page === "favoritos") {

                loadFavorites();

            } else {

                const active = isFavorite(meal.idMeal);

                button.textContent = active ? "♥️" : "♡";

                button.classList.toggle("active", active);

                button.setAttribute("aria-pressed", active);

            }

        });

        cards.appendChild(column);

    });
}

// ==========================================
// PÁGINA DE INICIO
// ==========================================

async function loadHome() {

    showStatus("Cargando recetas...");

    const data = await getData("search.php?f=b");

    renderMeals((data.meals || []).slice(0, 6));

    showStatus();
}

// ==========================================
// CATEGORÍAS
// ==========================================

async function loadCategories() {

    showStatus("Cargando categorías...");

    const data = await getData("categories.php");

    cards.innerHTML = "";

    const items = data.categories || [];

    items.forEach(category => {

        const column = document.createElement("div");

        column.className = "col-12 col-sm-6 col-lg-4";

        column.innerHTML = `
            <article class="card category-card h-100">

                <img
                    src="${safeImage(category.strCategoryThumb)}"
                    class="card-img-top"
                    alt="${escapeHTML(category.strCategory)}"
                    loading="lazy">

                <div class="card-body">

                    <h3 class="card-title">
                        ${escapeHTML(
                            translateCategory(category.strCategory)
                        )}
                    </h3>

                    <a
                        href="resultados.html?category=${encodeURIComponent(category.strCategory)}"
                        class="btn btn-success w-100">
                        Explorar recetas
                    </a>

                </div>

            </article>
        `;

        cards.appendChild(column);

    });

    showStatus(
        items.length + " categorías disponibles."
    );
}

// ==========================================
// RESULTADOS DE BÚSQUEDA
// ==========================================

async function loadResults() {

    let query = (params.get("q") || "").trim();

    const category = params.get("category");

    const title = document.getElementById("results-title");

    const input = document.getElementById("q");

    if (input) input.value = query;

    // Traducciones básicas para facilitar búsquedas

    const translations = {
        pollo: "chicken",
        carne: "beef",
        pescado: "fish",
        pastel: "cake",
        chocolate: "chocolate",
        arroz: "rice",
        pasta: "pasta",
        sopa: "soup",
        ensalada: "salad",
        cerdo: "pork",
        camarones: "shrimp",
        hamburguesa: "burger",
        pan: "bread",
        pizza: "pizza"
    };

    showStatus("Buscando recetas...");

    let data;

    if (category) {

        title.textContent =
            "Recetas de " + translateCategory(category);

        data = await getData(
            "filter.php?c=" + encodeURIComponent(category)
        );

        data.meals = (data.meals || []).map(meal => ({
            ...meal,
            strCategory: category
        }));

    } else if (query) {

        title.textContent = 'Resultados para "' + query + '"';

        const search = translations[query.toLowerCase()] || query;

        data = await getData(
            "search.php?s=" + encodeURIComponent(search)
        );

    } else {

        showStatus("Escribe el nombre de una receta.");

        return;
    }

    const meals = data.meals || [];

    renderMeals(meals);

    showStatus(
        meals.length + " recetas encontradas."
    );
}

// ==========================================
// DETALLE DE RECETA
// ==========================================

async function loadRecipe() {

    showStatus("Cargando receta...");

    const id = params.get("id");
    const random = params.get("random");

    let data;

    if (random === "1") {

        data = await getData("random.php");

    } else if (id) {

        data = await getData(
            "lookup.php?i=" + encodeURIComponent(id)
        );

    } else {

        showStatus("No seleccionaste ninguna receta.");

        return;
    }

    const meal = data.meals?.[0];

    if (!meal) {

        showStatus("La receta no está disponible.");

        return;
    }

    document.title = meal.strMeal + " | RecipeFinder";

    // Obtener ingredientes y cantidades

    let ingredients = "";

    for (let i = 1; i <= 20; i++) {

        const ingredient = meal["strIngredient" + i];

        const measure = meal["strMeasure" + i];

        if (ingredient && ingredient.trim()) {

            ingredients += `
                <li>
                    ${escapeHTML(measure || "")}
                    ${escapeHTML(ingredient)}
                </li>
            `;

        }

    }

    const detail = document.getElementById("recipe-detail");

    const saved = isFavorite(meal.idMeal);

    detail.innerHTML = `
        <div class="row g-4">

            <div class="col-12 col-lg-6">

                <img
                    src="${safeImage(meal.strMealThumb)}"
                    class="recipe-detail-img"
                    alt="${escapeHTML(meal.strMeal)}">

            </div>

            <div class="col-12 col-lg-6">

                <span class="badge mb-3">
                    ${escapeHTML(
                        translateCategory(meal.strCategory)
                    )}
                </span>

                <h2>${escapeHTML(meal.strMeal)}</h2>

                <p>
                    Origen:
                    ${escapeHTML(meal.strArea || "No especificado")}
                </p>

                <button
                    id="save-recipe"
                    type="button"
                    class="btn btn-success"
                    aria-pressed="${saved}">

                    ${saved
                        ? "♥️ Eliminar de favoritos"
                        : "♡ Guardar en favoritos"}

                </button>

                <h3>Ingredientes y cantidades</h3>

                <ul class="ingredients-list">
                    ${ingredients || "<li>No disponibles</li>"}
                </ul>

            </div>

        </div>

        <hr class="my-4">

        <section>

            <h3>Modo de preparación</h3>

            <p class="instructions">
                ${escapeHTML(
                    meal.strInstructions ||
                    "Instrucciones no disponibles."
                )}
            </p>

            <small class="text-muted">
                Los ingredientes y las instrucciones se muestran
                en el idioma original proporcionado por TheMealDB.
            </small>

        </section>
    `;

    const button = document.getElementById("save-recipe");

    button.addEventListener("click", () => {

        if (!toggleFavorite(meal)) return;

        const active = isFavorite(meal.idMeal);

        button.textContent = active
            ? "♥️ Eliminar de favoritos"
            : "♡ Guardar en favoritos";

        button.setAttribute("aria-pressed", active);

    });

    showStatus();
}

// ==========================================
// PÁGINA DE FAVORITOS
// ==========================================

function loadFavorites() {

    const favorites = getFavorites();

    if (favorites.length === 0) {

        cards.innerHTML = `
            <div class="col-12">

                <div class="empty-state">

                    <h2>♡</h2>

                    <h3>Aún no tienes recetas favoritas</h3>

                    <p>
                        Explora nuestras recetas y presiona
                        el corazón para guardarlas.
                    </p>

                    <a
                        href="categorias.html"
                        class="btn btn-success">
                        Descubrir recetas
                    </a>

                </div>

            </div>
        `;

        showStatus();

        return;
    }

    renderMeals(favorites);

    showStatus(
        favorites.length + " recetas guardadas."
    );
}

// ==========================================
// INICIALIZAR LA APLICACIÓN
// ==========================================

async function init() {

    try {

        switch (page) {

            case "index":
                await loadHome();
                break;

            case "categorias":
                await loadCategories();
                break;

            case "resultados":
                await loadResults();
                break;

            case "receta":
                await loadRecipe();
                break;

            case "favoritos":
                loadFavorites();
                break;

        }

    } catch (error) {

        console.error("RecipeFinder:", error);

        showStatus(
            "No fue posible cargar la información. " +
            "Verifica tu conexión a internet e intenta nuevamente."
        );

    }
}

document.addEventListener("DOMContentLoaded", init);