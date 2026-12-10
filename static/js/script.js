
// ==========================================
// CURRENCYPULSE - COMPLETE FRONTEND JAVASCRIPT
// ==========================================


// ==========================================
// API CONFIGURATION
// ==========================================

const API = {
    currencies: "/api/currencies/",
    rates: "/api/rates/",
    convert: "/api/convert/",
    history: "/api/history/",
    alerts: "/api/alerts/",
    historical: "/api/historical/"
};

let currencies = [];
let exchangeChart = null;


// ==========================================
// COMMON API FUNCTIONS
// ==========================================

async function getAPIResponse(response) {

    const text = await response.text();

    let data = {};

    if (text) {
        try {
            data = JSON.parse(text);
        } catch {
            data = { detail: text };
        }
    }

    if (!response.ok) {
        throw new Error(
            data.error ||
            data.detail ||
            `Request failed: ${response.status}`
        );
    }

    return data;
}


function getCSRFToken() {

    const cookie = document.cookie
        .split("; ")
        .find(row => row.startsWith("csrftoken="));

    return cookie ? cookie.split("=")[1] : "";
}


function formatDateTime(value) {

    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return value;
    }

    return date.toLocaleString();
}


// ==========================================
// 1. API STATUS
// ==========================================

function updateAPIStatus(message, connected) {

    const status = document.getElementById("api-status");

    if (status) {
        status.textContent = message;
        status.style.color = connected ? "#20c997" : "#ff7777";
    }
}


// ==========================================
// 2. LOAD CURRENCIES
// ==========================================

async function loadCurrencies() {

    try {

        const response = await fetch(API.currencies);

        const data = await getAPIResponse(response);

        currencies = data.currencies || [];

        populateCurrencyDropdowns();

        const count = document.getElementById("currency-count");

        if (count) {
            count.textContent = currencies.length;
        }

        updateAPIStatus("Connected", true);

        // Load dashboard features

        await Promise.allSettled([

            loadRates(),

            loadHistoricalChart(),

            loadConversionHistory(),

            loadCurrencyAlerts()

        ]);

    } catch (error) {

        console.error("Currency loading error:", error);

        updateAPIStatus("Connection failed", false);

        showRatesError("Unable to load currencies. Please refresh.");

    }
}


// ==========================================
// 3. POPULATE CURRENCY DROPDOWNS
// ==========================================

function populateCurrencyDropdowns() {

    const selectIds = [
        "from-currency",
        "to-currency",
        "base-currency",
        "chart-currency"
    ];

    selectIds.forEach(id => {

        const select = document.getElementById(id);

        if (!select) return;

        const previousValue = select.value;

        select.innerHTML = "";

        currencies.forEach(currency => {

            if (
                id === "chart-currency" &&
                currency.code === "USD"
            ) {
                return;
            }

            const option = new Option(
                `${currency.code} - ${currency.name}`,
                currency.code
            );

            select.add(option);

        });

        if (
            previousValue &&
            [...select.options].some(
                option => option.value === previousValue
            )
        ) {

            select.value = previousValue;

        } else {

            select.value =
                id === "to-currency" || id === "chart-currency"
                    ? "INR"
                    : "USD";

        }

    });

}


// ==========================================
// 4. LOAD EXCHANGE RATES
// ==========================================

async function loadRates() {

    const container = document.getElementById("rates-container");

    const baseSelect = document.getElementById("base-currency");

    if (!container || !baseSelect || !currencies.length) return;

    const base = baseSelect.value;

    const quotes = currencies
        .map(currency => currency.code)
        .filter(code => code !== base);

    container.innerHTML =
        '<div class="loading">Fetching latest rates...</div>';

    try {

        const params = new URLSearchParams({

            base: base,

            quotes: quotes.join(",")

        });

        const response = await fetch(
            `${API.rates}?${params}`
        );

        const data = await getAPIResponse(response);

        displayRates(data.rates, base);

        const baseDisplay = document.getElementById("base-display");

        if (baseDisplay) {
            baseDisplay.textContent = base;
        }

        if (data.rates && data.rates.length > 0) {

            const updated = document.getElementById("last-updated");

            if (updated) {
                updated.textContent = data.rates[0].rate_date;
            }

        }

        updateAPIStatus("Connected", true);

    } catch (error) {

        console.error("Rate loading error:", error);

        showRatesError("Unable to fetch rates. Please try again.");

        updateAPIStatus("Connection failed", false);

    }

}


// ==========================================
// 5. DISPLAY RATE CARDS
// ==========================================

function displayRates(rates, base) {

    const container = document.getElementById("rates-container");

    if (!container) return;

    container.innerHTML = "";

    if (!rates || rates.length === 0) {

        showRatesError("No exchange rates available.");

        return;
    }

    rates.forEach(item => {

        const card = document.createElement("div");

        card.className = "rate-card";

        const currency = currencies.find(
            c => c.code === item.target_currency
        );

        const name = currency
            ? currency.name
            : item.target_currency;

        card.innerHTML = `
            <h3>${base} → ${item.target_currency}</h3>

            <div class="rate-value">
                ${Number(item.rate).toFixed(4)}
            </div>

            <p>${name}</p>

            <p>Rate date: ${item.rate_date}</p>
        `;

        container.appendChild(card);

    });

}


function showRatesError(message) {

    const container = document.getElementById("rates-container");

    if (container) {
        container.textContent = message;
    }

}


// ==========================================
// 6. CURRENCY CONVERTER
// ==========================================

async function convertCurrency() {

    const fromElement = document.getElementById("from-currency");

    const toElement = document.getElementById("to-currency");

    const amountElement = document.getElementById("amount");

    const result = document.getElementById("conversion-result");

    const button = document.getElementById("convert-btn");

    if (!fromElement || !toElement || !amountElement || !result) {
        return;
    }

    const from = fromElement.value;

    const to = toElement.value;

    const amount = amountElement.value;

    if (
        amount.trim() === "" ||
        !Number.isFinite(Number(amount)) ||
        Number(amount) < 0
    ) {

        result.textContent =
            "Please enter a valid non-negative amount.";

        return;
    }

    const params = new URLSearchParams({

        from: from,

        to: to,

        amount: amount

    });

    if (button) {

        button.disabled = true;

        button.textContent = "Converting...";

    }

    try {

        const response = await fetch(
            `${API.convert}?${params}`
        );

        const data = await getAPIResponse(response);

        const converted = Number(data.converted_amount);

        result.innerHTML = `
            <p>${Number(amount).toLocaleString()} ${from}</p>

            <h2>
                ${converted.toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 4
                })} ${to}
            </h2>

            <p>
                Exchange rate: 1 ${from} =
                ${Number(data.exchange_rate).toFixed(6)} ${to}
            </p>

            <p>Rate date: ${data.date || "Not available"}</p>
        `;

        // Refresh history after conversion

        await loadConversionHistory();

    } catch (error) {

        console.error("Conversion error:", error);

        result.textContent = error.message;

    } finally {

        if (button) {

            button.disabled = false;

            button.textContent = "Convert Currency →";

        }

    }

}


// ==========================================
// 7. SWAP CURRENCIES
// ==========================================

function swapCurrencies() {

    const from = document.getElementById("from-currency");

    const to = document.getElementById("to-currency");

    if (!from || !to) return;

    const temporary = from.value;

    from.value = to.value;

    to.value = temporary;

    convertCurrency();

}


// ==========================================
// 8. HISTORICAL EXCHANGE RATE CHART
// ==========================================

function formatLocalDate(date) {

    const year = date.getFullYear();

    const month = String(date.getMonth() + 1).padStart(2, "0");

    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;

}


async function loadHistoricalChart() {

    const chartSelect = document.getElementById("chart-currency");

    const chartMessage = document.getElementById("chart-message");

    if (!chartSelect || !chartMessage) return;

    const quote = chartSelect.value;

    const endDate = new Date();

    const startDate = new Date();

    startDate.setDate(startDate.getDate() - 30);

    const start = formatLocalDate(startDate);

    const end = formatLocalDate(endDate);

    chartMessage.textContent =
        "Loading historical exchange rates...";

    try {

        const params = new URLSearchParams({

            base: "USD",

            quote: quote,

            from: start,

            to: end

        });

        const response = await fetch(
            `${API.historical}?${params}`
        );

        const result = await getAPIResponse(response);

        const data = result.history || [];

        if (!data.length) {
            throw new Error("No historical data found.");
        }

        data.sort((a, b) => a.date.localeCompare(b.date));

        const labels = data.map(item => item.date);

        const values = data.map(item => Number(item.rate));

        drawChart(labels, values, quote);

        chartMessage.textContent =
            `Showing historical USD/${quote} rates for the last 30 days.`;

    } catch (error) {

        console.error("Chart error:", error);

        chartMessage.textContent =
            "Unable to load historical chart data.";

    }

}


// ==========================================
// 9. DRAW CHART
// ==========================================

function drawChart(labels, values, quote) {

    const canvas = document.getElementById("exchange-chart");

    if (!canvas) return;

    if (typeof Chart === "undefined") {

        console.error("Chart.js is not loaded.");

        return;
    }

    if (exchangeChart) {
        exchangeChart.destroy();
    }

    exchangeChart = new Chart(canvas, {

        type: "line",

        data: {

            labels: labels,

            datasets: [{

                label: `USD / ${quote}`,

                data: values,

                borderColor: "#4385f5",

                backgroundColor: "rgba(67,133,245,0.12)",

                borderWidth: 2,

                tension: 0.35,

                fill: true,

                pointRadius: 2,

                pointHoverRadius: 5

            }]

        },

        options: {

            responsive: true,

            maintainAspectRatio: false,

            plugins: {

                legend: {

                    labels: {

                        color: "#f1f5f9"

                    }

                }

            },

            scales: {

                x: {

                    ticks: {

                        color: "#91a0b8",

                        maxTicksLimit: 8

                    },

                    grid: {

                        color: "#26344d"

                    }

                },

                y: {

                    ticks: {

                        color: "#91a0b8"

                    },

                    grid: {

                        color: "#26344d"

                    }

                }

            }

        }

    });

}


// ==========================================
// 10. CONVERSION HISTORY API
// ==========================================

async function loadConversionHistory() {

    const body = document.getElementById("history-body");

    if (!body) {

        console.error("History table body not found.");

        return;
    }

    body.innerHTML = `
        <tr>
            <td colspan="5">Loading history...</td>
        </tr>
    `;

    try {

        const response = await fetch(API.history, {

            method: "GET",

            headers: {
                "Accept": "application/json"
            }

        });

        const data = await getAPIResponse(response);

        const history = Array.isArray(data)
            ? data
            : (data.history || []);

        body.innerHTML = "";

        if (!history.length) {

            body.innerHTML = `
                <tr>
                    <td colspan="5">
                        No conversion history available.
                    </td>
                </tr>
            `;

            console.log("History API connected successfully.");

            return;
        }

        history.forEach(item => {

            const row = document.createElement("tr");

            const values = [

                item.from_currency,

                item.to_currency,

                item.amount,

                item.converted_amount,

                formatDateTime(item.created_at)

            ];

            values.forEach(value => {

                const cell = document.createElement("td");

                cell.textContent = value ?? "—";

                row.appendChild(cell);

            });

            body.appendChild(row);

        });

        console.log("History API connected successfully.");

    } catch (error) {

        console.error("History API error:", error);

        body.innerHTML = `
            <tr>
                <td colspan="5">
                    Unable to load conversion history.
                </td>
            </tr>
        `;

    }

}


// ==========================================
// 11. CREATE ALERT INTERFACE
// ==========================================

function createAlertInterface() {

    const section = document.getElementById("alerts");

    if (!section) return;

    if (document.getElementById("alerts-panel")) return;

    const panel = document.createElement("div");

    panel.id = "alerts-panel";

    panel.className = "alerts-panel";

    panel.innerHTML = `

        <h3>Create Currency Alert</h3>

        <form id="alert-form">

            <label for="alert-base">Base Currency</label>

            <select id="alert-base" required></select>


            <label for="alert-target">Target Currency</label>

            <select id="alert-target" required></select>


            <label for="alert-condition">Condition</label>

            <select id="alert-condition" required>

                <option value="above">Above</option>

                <option value="below">Below</option>

            </select>


            <label for="alert-rate">Target Exchange Rate</label>

            <input
                type="number"
                id="alert-rate"
                min="0.000001"
                step="any"
                placeholder="Enter target rate"
                required
            >


            <button type="submit" id="create-alert-btn">
                Create Alert
            </button>

        </form>


        <p id="alert-message" role="status"></p>


        <h3>Your Currency Alerts</h3>

        <div id="alerts-list">
            Loading alerts...
        </div>

    `;

    section.appendChild(panel);

    populateAlertDropdowns();

    document.getElementById("alert-form")
        .addEventListener("submit", createCurrencyAlert);

}


// ==========================================
// 12. POPULATE ALERT DROPDOWNS
// ==========================================

function populateAlertDropdowns() {

    ["alert-base", "alert-target"].forEach(id => {

        const select = document.getElementById(id);

        if (!select) return;

        const previousValue = select.value;

        select.innerHTML = "";

        currencies.forEach(currency => {

            select.add(new Option(

                `${currency.code} - ${currency.name}`,

                currency.code

            ));

        });

        if (
            previousValue &&
            [...select.options].some(
                option => option.value === previousValue
            )
        ) {

            select.value = previousValue;

        }

    });

    const base = document.getElementById("alert-base");

    const target = document.getElementById("alert-target");

    if (base && !base.value) base.value = "USD";

    if (target && !target.value) target.value = "INR";

}


// ==========================================
// 13. CREATE CURRENCY ALERT - POST API
// ==========================================

async function createCurrencyAlert(event) {

    event.preventDefault();

    const base = document.getElementById("alert-base").value;

    const target = document.getElementById("alert-target").value;

    const condition = document.getElementById("alert-condition").value;

    const rate = document.getElementById("alert-rate").value;

    const message = document.getElementById("alert-message");

    const button = document.getElementById("create-alert-btn");

    if (base === target) {

        message.textContent =
            "Please select two different currencies.";

        return;
    }

    if (
        !Number.isFinite(Number(rate)) ||
        Number(rate) <= 0
    ) {

        message.textContent =
            "Please enter a valid positive target rate.";

        return;
    }

    button.disabled = true;

    message.textContent = "Creating alert...";

    try {

        const response = await fetch(API.alerts, {

            method: "POST",

            credentials: "same-origin",

            headers: {

                "Content-Type": "application/json",

                "Accept": "application/json",

                "X-CSRFToken": getCSRFToken()

            },

            body: JSON.stringify({

                base_currency: base,

                target_currency: target,

                condition: condition,

                target_rate: rate

            })

        });

        await getAPIResponse(response);

        message.textContent =
            "Currency alert created successfully!";

        document.getElementById("alert-form").reset();

        populateAlertDropdowns();

        // Restore default selection after reset

        document.getElementById("alert-base").value = "USD";

        document.getElementById("alert-target").value = "INR";

        await loadCurrencyAlerts();

    } catch (error) {

        console.error("Alert creation error:", error);

        message.textContent = error.message;

    } finally {

        button.disabled = false;

    }

}


// ==========================================
// 14. LOAD CURRENCY ALERTS - GET API
// ==========================================

async function loadCurrencyAlerts() {

    createAlertInterface();

    const container = document.getElementById("alerts-list");

    if (!container) return;

    container.textContent = "Loading alerts...";

    try {

        const response = await fetch(API.alerts, {

            method: "GET",

            headers: {
                "Accept": "application/json"
            }

        });

        const data = await getAPIResponse(response);

        const alerts = Array.isArray(data)
            ? data
            : (data.alerts || []);

        container.innerHTML = "";

        if (!alerts.length) {

            container.textContent =
                "No currency alerts created yet.";

            console.log("Alerts API connected successfully.");

            return;
        }

        alerts.forEach(alert => {

            const card = document.createElement("div");

            card.className = "alert-card";

            const details = document.createElement("p");

            details.textContent =

                `${alert.base_currency} → ${alert.target_currency} | ` +

                `${String(alert.condition).toUpperCase()} ` +

                `${alert.target_rate}`;

            const status = document.createElement("p");

            status.textContent = alert.is_active
                ? "Status: Active"
                : "Status: Inactive";

            const deleteButton = document.createElement("button");

            deleteButton.type = "button";

            deleteButton.textContent = "Delete Alert";

            deleteButton.addEventListener("click", () => {

                deleteCurrencyAlert(alert.id);

            });

            card.appendChild(details);

            card.appendChild(status);

            card.appendChild(deleteButton);

            container.appendChild(card);

        });

        console.log("Price Alerts API connected successfully.");

    } catch (error) {

        console.error("Alerts API error:", error);

        container.textContent =
            "Unable to connect to Price Alerts backend.";

    }

}


// ==========================================
// 15. DELETE CURRENCY ALERT - DELETE API
// ==========================================

async function deleteCurrencyAlert(alertId) {

    if (!confirm("Are you sure you want to delete this alert?")) {
        return;
    }

    try {

        const response = await fetch(

            `${API.alerts}${alertId}/`,

            {

                method: "DELETE",

                credentials: "same-origin",

                headers: {

                    "X-CSRFToken": getCSRFToken()

                }

            }

        );

        // HTTP 204 can have an empty response body

        if (!response.ok) {

            await getAPIResponse(response);

        }

        await loadCurrencyAlerts();

        const message = document.getElementById("alert-message");

        if (message) {

            message.textContent =
                "Alert deleted successfully!";

        }

    } catch (error) {

        console.error("Delete alert error:", error);

        alert(error.message);

    }

}


// ==========================================
// 16. EVENT LISTENERS
// ==========================================

function bindClick(id, callback) {

    const element = document.getElementById(id);

    if (!element) return;

    if (element.dataset.listenerAdded === "true") return;

    element.addEventListener("click", callback);

    element.dataset.listenerAdded = "true";

}


// ==========================================
// 17. INITIALIZE DASHBOARD
// ==========================================

function initializeDashboard() {

    // Base currency change

    const baseSelect = document.getElementById("base-currency");

    if (baseSelect) {

        baseSelect.addEventListener("change", loadRates);

    }


    // Historical chart currency change

    const chartSelect = document.getElementById("chart-currency");

    if (chartSelect) {

        chartSelect.addEventListener("change", loadHistoricalChart);

    }


    // Dashboard buttons

    bindClick("convert-btn", convertCurrency);

    bindClick("swap-btn", swapCurrencies);

    bindClick("refresh-btn", loadRates);

    bindClick("refresh-rates", loadRates);

    bindClick("refresh-rates-btn", loadRates);

    bindClick("refresh-history", loadConversionHistory);

    bindClick("refresh-alerts", loadCurrencyAlerts);


    // Load all dashboard data

    loadCurrencies();

}


// ==========================================
// 18. START APPLICATION
// ==========================================

if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        initializeDashboard
    );

} else {

    initializeDashboard();

}