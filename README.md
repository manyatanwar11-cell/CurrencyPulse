# CurrencyPulse – Real-Time Currency Exchange Rate Tracker

## 1. Project Overview
CurrencyPulse is a web-based currency exchange rate tracker developed using Python and Django. It allows users to check real-time exchange rates, convert currencies, view historical exchange rate trends, maintain conversion history, and create price alerts.

## 2. Objectives
- To provide updated currency exchange rates.
- To make currency conversion simple and convenient.
- To display historical exchange rate trends.
- To maintain a record of previous conversions.
- To allow users to set exchange rate alerts.

## 3. Technologies Used
- **Backend:** Python, Django
- **API Framework:** Django REST Framework
- **Database:** SQLite
- **Frontend:** HTML, CSS, JavaScript
- **Charts:** Chart.js
- **Exchange Rate API:** Frankfurter API

## 4. Key Features
- Real-time exchange rate tracking
- Currency conversion
- Support for multiple currencies
- Historical exchange rate charts
- Conversion history
- Price alerts for selected currency pairs
- Interactive dashboard

## 5. Project Structure
```text
CurrencyPulse/
├── currency_project/
├── tracker/
├── templates/
├── static/
│   ├── css/
│   └── js/
├── manage.py
├── requirements.txt
└── README.md
```

## 6. Installation and Setup

### Step 1: Clone the repository
```bash
git clone https://github.com/manyatanwar11-cell/CurrencyPulse.git
cd CurrencyPulse
```

### Step 2: Create a virtual environment
```bash
python -m venv venv
```

### Step 3: Activate the environment

For macOS/Linux:
```bash
source venv/bin/activate
```

### Step 4: Install dependencies
```bash
pip install -r requirements.txt
```

### Step 5: Apply migrations
```bash
python manage.py migrate
```

### Step 6: Run the server
```bash
python manage.py runserver
```

Open this URL in your browser:
`http://127.0.0.1:8000/`

## 7. Future Scope
- User authentication
- More currency options
- Advanced exchange rate analytics
- Improved alert notifications

## 8. Developed By
**Manya Tanwar**  
B.Tech – Data Science  
IIST

## 9. Conclusion
CurrencyPulse provides a simple and interactive platform for tracking currency exchange rates and performing currency conversions. It combines backend API integration with an interactive frontend dashboard.
## 10. Project Screenshots


## 10. Project Screenshots

### Dashboard
![CurrencyPulse Dashboard](https://raw.githubusercontent.com/manyatanwar11-cell/CurrencyPulse/main/dashboard.png)

### Currency Converter
![Currency Converter](https://raw.githubusercontent.com/manyatanwar11-cell/CurrencyPulse/main/converter.png)

### Currency Analytics
![Currency Analytics](https://raw.githubusercontent.com/manyatanwar11-cell/CurrencyPulse/main/analytics.png)
