

\# 🏏 Krikbuzz Live



\### AI-Powered Live Cricket Match Centre



Krikbuzz Live is a full-stack cricket application that provides

real-time match scores, ball-by-ball commentary, statistical

match predictions, interactive leaderboards and a Gemini-powered

AI cricket assistant.



\## 🚀 Features



\- Real-time cricket score updates using WebSockets

\- Ball-by-ball commentary

\- Live, upcoming and completed match filters

\- T20 innings and target management

\- Statistical win probability estimation

\- Projected scores and required run rates

\- User predictions and virtual reward points

\- Interactive leaderboard

\- Gemini AI cricket assistant

\- Match-specific chatbot history

\- JWT-based user authentication

\- Argon2 password hashing

\- Role-based access control

\- Admin dashboard for match management

\- Responsive React user interface



\## 🛠️ Technology Stack



| Category | Technologies |

|----------|-------------|

| Frontend | React, Vite, JavaScript, CSS |

| Backend | Python, FastAPI |

| Database | MySQL |

| ORM | SQLAlchemy |

| Authentication | JWT, Argon2 |

| Real-Time Communication | WebSockets |

| Generative AI | Google Gemini |

| Data Visualization | Recharts |

| HTTP Client | Axios |

| Version Control | Git, GitHub |



\## 🏗️ System Architecture



```mermaid

flowchart TD

&#x20;   A\[React Frontend] --> B\[FastAPI Backend]

&#x20;   A <-->|WebSocket| B

&#x20;   B --> C\[SQLAlchemy ORM]

&#x20;   C --> D\[(MySQL Database)]

&#x20;   B --> E\[Gemini AI API]

&#x20;   B --> F\[Statistical Prediction Engine]

&#x20;   B --> G\[JWT Authentication]

```



\## 📂 Project Structure



```text

krikbuzz-live/

├── backend/

│   ├── main.py

│   ├── auth.py

│   ├── database.py

│   ├── models.py

│   ├── schemas.py

│   ├── matches.py

│   ├── scoring.py

│   ├── live.py

│   ├── predictions.py

│   ├── user\_predictions.py

│   ├── chatbot.py

│   ├── requirements.txt

│   └── .env.example

├── frontend/

│   ├── src/

│   │   ├── App.jsx

│   │   ├── Auth.jsx

│   │   ├── MatchDetails.jsx

│   │   ├── Predictions.jsx

│   │   ├── Chatbot.jsx

│   │   ├── AdminDashboard.jsx

│   │   └── api.js

│   ├── public/

│   └── package.json

├── .gitignore

└── README.md

```



\## ⚙️ Installation and Setup



\### Prerequisites



\- Python 3.13

\- Node.js and npm

\- MySQL Server

\- Git

\- Google Gemini API key



\### Backend Setup



```bash

cd backend

python -m venv venv

```



Activate the virtual environment on Windows:



```bash

venv\\Scripts\\activate

```



Install dependencies:



```bash

pip install -r requirements.txt

```



Create the MySQL database:



```sql

CREATE DATABASE krikbuzz\_db;

```



Import the required database schema before starting

the backend.



Copy `.env.example` to `.env` and configure your

database credentials, JWT secret and Gemini API key.



Start the backend:



```bash

python -m uvicorn main:app --host 127.0.0.1 --port 8000

```



Backend URL:



http://127.0.0.1:8000



Swagger API Documentation:



http://127.0.0.1:8000/docs



\### Frontend Setup



Open another terminal:



```bash

cd frontend

npm install

npm run dev

```



Frontend URL:



http://localhost:5173



\### Production Build



```bash

npm run build

```



\## 🔌 API Modules



| Module | Functionality |

|--------|--------------|

| Authentication | Registration, login and user profile |

| Matches | Create, start and complete matches |

| Scoring | Ball-by-ball scoring and scorecards |

| WebSockets | Real-time match updates |

| Predictions | Statistical match analysis |

| User Predictions | Prediction points and leaderboard |

| Chatbot | Gemini-powered cricket assistant |



\## 🛡️ Security



\- JWT-based authentication

\- Argon2 password hashing

\- Administrator authorization

\- Protected API endpoints

\- Environment-based credential configuration

\- Sensitive files excluded through Git ignore rules



\## 📊 Prediction System



The prediction engine uses match conditions, current

run rate, wickets, target and remaining deliveries

to estimate match outcomes.



Predictions are statistical estimates and are not

guaranteed outcomes.



\## 🤖 AI Cricket Assistant



The Gemini-powered assistant provides match-specific

analysis using scorecards, recent deliveries and

statistical prediction data.



\## 👨‍💻 Admin Dashboard



Administrators can:



\- Create cricket matches

\- Start matches

\- Record runs, wickets and extras

\- Manage innings

\- Update live commentary

\- Complete matches



\## 🔮 Future Enhancements



\- External live cricket data integration

\- Player statistics and profiles

\- Advanced machine learning predictions

\- Automatic WebSocket reconnection

\- Mobile application

\- Cloud deployment

\- Automated testing and CI/CD



\## 📌 Project Status



Core application features implemented and tested locally.

Production deployment and further security hardening

are planned.



\---



Built using React, FastAPI, MySQL and Google Gemini.





