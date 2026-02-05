# Social App (College Community)

A full-stack college community platform with posts, comments, likes, direct and room chat, lost-and-found, complaints, and a campus marketplace. The project is containerized with Docker and uses a Next.js frontend with a Node/Express API backed by PostgreSQL.

---

## Features

* JWT-based authentication and authorization
* User profiles
* Post feed with comments, likes, and images
* Direct messages and room-based chat (Socket.IO)
* Marketplace listings with images
* Lost-and-found and complaints modules
* Admin endpoints for moderation
* UI toggles to show or hide timestamps and IDs

---

## Screenshots

Home  
![Home](screenshots/home.PNG)

Login  
![Login](screenshots/login.PNG)

Register  
![Register](screenshots/register.PNG)

Chat  
![Chat](screenshots/chat.PNG)

Marketplace  
![Marketplace](screenshots/market.PNG)

Admin  
![Admin](screenshots/admin.PNG)

---

## Tech Stack

* Frontend: Next.js (React)
* Backend: Node.js (Express)
* Database: PostgreSQL
* Realtime: Socket.IO
* Containerization: Docker Compose

---

## Project Structure

```
social-app/
|-- apps/
|   |-- api/
|   |-- web/
|-- db/
|   |-- schema.sql
|-- docker-compose.yml
|-- README.md
```

---

## Setup

1. Clone the repository

```bash
git clone https://github.com/<username>/<repo-name>.git
cd <repo-name>
```

2. Run with Docker

```bash
docker compose up --build
```

3. Open the web app

Check `docker-compose.yml` for the web service port and open it in your browser.

---

## Database

The PostgreSQL schema lives in `db/schema.sql`.

If you want to load it manually, use a command like this:

```bash
psql -h <host> -U <user> -d <db_name> -f db/schema.sql
```

The API also creates required tables on startup if they do not exist.

---

## Development Notes

* Git is managed on the host machine, not inside Docker.
* Containers are used for runtime and services.

---

## Git Workflow

```bash
git add .
git commit -m "your message"
git push origin main
```

---

## License

This project is for educational and community use. Add a license if you plan to distribute.

---

## Author

**Dhanancheyan**  
