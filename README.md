
# AI Ticket Management System and Customer Support

A web-based customer support system that helps customers raise support tickets and enables agents and administrators to manage and resolve them efficiently using AI-powered features.

## Technology Stack

- **Backend:** Python, Django, Django REST Framework
- **Frontend:** React.js, Vite, Tailwind CSS
- **Database:** MySQL
- **AI Integration:** Google Gemini API
- **Authentication:** JWT and Google Login

## Main Features

- User authentication and role-based access
- Customer and agent management
- Complaint and ticket management
- Category-based ticket numbers
- Ticket messaging and file attachments
- AI-powered ticket classification
- AI FAQ assistant and suggested replies
- FAQ management
- Ticket status notifications
- Feedback and ratings
- Admin dashboard and analytics

## User Roles

- **Customer:** Create tickets, track progress, communicate with agents, view FAQs, upload attachments, and submit feedback.
- **Agent:** Manage assigned tickets, respond to customers, use AI assistance, and update ticket status.
- **Admin:** Manage customers and agents, monitor tickets, view feedback, and access analytics.

## Installation and Running

### 1. Clone the Repository

```bash
git clone https://github.com/mamathajetta9-svg/Ai-Ticket-Management-System-and-Customer-Support.git
cd Ai-Ticket-Management-System-and-Customer-Support
```

### 2. Backend Setup

```bash
cd backend
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

Configure your environment variables in the `.env` file before running the backend.

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the frontend at:

http://localhost:5173/

Backend API:

http://127.0.0.1:8000/

## Testing

### Backend

```bash
python manage.py test
```

### Frontend

```bash
npm run build
```

---

**Project Status:** Backend and frontend implementation completed, with testing and integration verification.
