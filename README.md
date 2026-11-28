# Supply_Prescript

SupplyPrescript is a shipment decision-support application that
combines machine-learning-based delivery-risk prediction with shipment
recommendations, decision execution, and outcome tracking.

The application contains a React frontend, a FastAPI backend, a
PostgreSQL database, and an XGBoost machine-learning module.
Project features
- Create and view shipments.
- Predict shipment late-delivery risk and estimated days late using
  the production XGBoost V2 models.
- Retrieve recommendations for a shipment.
- Execute a selected shipment decision.
- Record actual decision outcomes and view outcome data for analytics.
- Validate shipment predictions and backend functionality with
  automated tests.
Technology stack
  Layer                               Technologies
  Frontend                            React 19, Vite, React Router,
Axios, Recharts, Framer Motion

  Backend                             Python, FastAPI, Pydantic, Uvicorn

  Database                            PostgreSQL, Psycopg 3

  Machine learning                    Python, XGBoost, Pandas, NumPy,
Scikit-learn, Joblib
Testing                             Pytest, unittest
Repository structure
Supply_Prescript/
├── backend/
│   ├── backups/
│   ├── tests/
│   ├── database.py
│   ├── init_db.py
│   ├── main.py
│   ├── optimization.py
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   │   ├── Analytics.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   └── ShipmentDetail.jsx
│   │   ├── services/
│   │   │   └── api.js
│   │   └── App.jsx
│   └── package.json
├── ml/
│   ├── artifacts/
│   ├── backups/
│   ├── data/
│   ├── experiments/
│   ├── reports/
│   ├── src/
│   │   ├── predict.py
│   │   ├── train_model.py
│   │   └── validation and audit scripts
│   ├── tests/
│   └── requirements.txt
└── README.md
Machine-learning module
Production model
The production prediction interface uses XGBoost V2. It combines two
models:
1. An XGBoost classifier that estimates late-delivery risk.
2. An XGBoost regressor that estimates the expected number of days
   late.
The prediction interface is implemented in ml/src/predict.py.

Production artifacts expected by the prediction module:
ml/artifacts/
├── delay_classifier.joblib
├── days_late_regressor.joblib
└── model_metadata.json
The prediction module uses the model metadata to load the configured
classification threshold and model version. The production V2 threshold
is 0.35.
Input features
The V2 model expects these 16 features:
1. Type
2. Category Id
3. Category Name
4. Customer Segment
5. Department Id
6. Department Name
7. Market
8. Order Item Discount
9. Order Item Discount Rate
10. Order Item Product Price
11. Order Item Quantity
12. Product Category Id
13. Product Price
14. Shipping Mode
15. order_month
16. order_dayofweek
Dataset and validation
The model evaluation report identifies DataCoSupplyChainDataset.csv as
the source dataset.
- Original dataset: 180,519 rows and 53 columns.
- Cancelled rows excluded: 7,754.
- Cleaned dataset: 172,765 rows.
- Eligible unique orders: 62,897.
- Split strategy: order-aware chronological 70:10:20.
- Training: 132,175 rows across 44,027 orders.
- Validation: 18,807 rows across 6,290 orders.
- Test: 21,783 rows across 12,580 orders.
- No order overlap was detected between the splits.
The dataset file is expected under ml/data/. Use the dataset and
preprocessing assumptions documented by the project when reproducing
training.
V2 evaluation results
The following are the reported V2 test-set results:

  Classification metric      Result
  Decision threshold           0.35
Accuracy                  57.999%
Precision                 57.894%
Recall                    98.062%
F1-score                  72.806%
ROC-AUC                   74.429%

Classification confusion matrix:

  Actual / Predicted     On-time     Late
  On-time                    387    8,907
Late                       242   12,247

Regression results:

  Regression metric               Result
  Mean Absolute Error         0.702 days
Root Mean Squared Error     0.891 days

Evaluation note: V2 has high recall for late-risk shipments, but it
also produces a substantial number of false positives. Its predictions
should be treated as decision-support estimates, not guarantees of
delivery outcomes.

The detailed evaluation is in ml/reports/model_evaluation.md;
structured metrics are in ml/reports/metrics.json. V3, V4, and V5
files in the experiments and reports directories are experimental
records; V2 remains the configured production model.
Prerequisites
Install the following before running the application:
- Python 3.10 or a compatible Python version.
- Node.js and npm.
- PostgreSQL.
- Git.
The commands below use Windows PowerShell and assume the repository root
is the current directory.
Setup
1. Clone the repository
git clone https://github.com/Tushardalu07/Supply_Prescript.git
cd Supply_Prescript
2. Create and activate a Python virtual environment
python -m venv .venv
.\.venv\Scripts\Activate.ps1
If PowerShell blocks activation, use the activation instructions
appropriate for your local execution policy, or run the environment's
Python executable directly.
3. Install Python dependencies
Install backend and ML dependencies:
python -m pip install -r backend/requirements.txt
python -m pip install -r ml/requirements.txt
4. Configure PostgreSQL
Start the PostgreSQL service and create the database if it does not
already exist:
CREATE DATABASE supply_prescript;
The backend connection settings in backend/database.py currently use:
- Host: localhost
- Port: 5432
- Database: supply_prescript
- User: postgres
- Password: read from the DB_PASSWORD environment variable
Set the password in the current PowerShell session. The following
prompts securely instead of putting the password in shell history:
$securePassword = Read-Host "Enter PostgreSQL password" -AsSecureString
$env:DB_PASSWORD = [System.Net.NetworkCredential]::new("", $securePassword).Password
Initialize the database tables:
python -m backend.init_db
The initialization script creates the shipments, decisions, and
outcomes tables and adds the ml_features JSONB column to shipments
if it is missing.

Keep DB_PASSWORD set in the same PowerShell session used to start the
backend.
5. Start the backend
From the repository root, with the virtual environment active and
DB_PASSWORD set:
python -m uvicorn backend.main:app --reload --port 8001
The API base URL used by the frontend is:
http://localhost:8001
The root endpoint is GET /. FastAPI's interactive API documentation is
normally available at /docs while the server is running.
6. Start the frontend
Open a second PowerShell terminal:
cd frontend
npm install
npm run dev
Open the local URL printed by Vite in the terminal. The frontend API
service currently targets http://localhost:8001.
Backend API
The following routes are defined in backend/main.py:
  Method                  Endpoint                                     Purpose
  GET                     /                                          API root

  GET                     /shipments                                 Retrieve shipments

  POST                    /shipments                                 Create a shipment

  DELETE                  /shipments/{shipment_id}                   Delete a shipment

  GET                     /shipments/{shipment_id}/recommendations   Retrieve shipment
recommendations

  POST                    /shipments/{shipment_id}/execute           Execute a selected
decision

  GET                     /outcomes                                  Retrieve recorded
outcomes

  PUT                     /outcomes/{decision_record_id}             Update an outcome

  POST                    /predict                                   Request a prediction
GET                     /shipments/{shipment_id}/prediction        Retrieve a saved
shipment prediction
For exact request and response schemas, run the backend and inspect its
interactive OpenAPI documentation at http://localhost:8001/docs.
Database tables
The database initialization script defines three tables:
- shipments: shipment identifier, shipping days, expected days,
  creation timestamp, and ML features stored as JSONB.
- decisions: selected decision information, predicted days and
  cost, score, and a reference to the shipment.
- outcomes: actual days and cost associated with a decision
  record.
Foreign-key constraints connect decisions to shipments and outcomes to
decisions.
Testing
Run the backend and ML test suites from the repository root:
python -m pytest backend ml -v
The project verification recorded 41 passed tests and 1 warning.
Test results can vary with environment and dependency versions; rerun
the command in your environment to verify.
Team contributions
The project work was divided across four members:
  Member                              Responsibility
  Satyendra                           Predictive ML model: data
preparation, shipment delay
classification and delay-duration
prediction

  Shubham                             Optimization engine

  Aasavari                            Backend and PostgreSQL integration
Tushar                              React frontend and dashboard
Important notes
- Do not commit database passwords or other secrets.
- The frontend API base URL is currently configured directly in
  frontend/src/services/api.js; update it if the backend is hosted
  at a different address.
- The production prediction module expects the V2 artifacts listed
  above.
- Keep experimental model scripts and reports separate from the
  production prediction path.
- Model outputs are estimates based on historical data and should be
  evaluated alongside operational information.
Repository
GitHub: https://github.com/Tushardalu07/Supply_Prescript