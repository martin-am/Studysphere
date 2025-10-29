# StudySphere - A Comprehensive Study Spot Guide

## Team Members

* Halil Ibas
* Anixon Soney
* Ariana Lapaix
* Martin Amoamah

---

## Project Description

The StudySphere project aims to address the difficulty students face in finding suitable study spots on campus by creating a centralized, mobile-first web application. The application will function as a “Yelp-style” guide, allowing students to discover, review, and rate study locations such as libraries, cafés, and lounges. It will feature an interactive map and detailed spot profiles that include information such as Wi-Fi quality, outlet availability, and seating comfort. Students will also be able to submit anonymous reviews and ratings, which lowers the barrier to participation and ensures privacy. To enhance the usefulness of the app, a “typical busyness” indicator will be included based on recent user reports, helping students choose the best place to study at any given time. The application will be built using a React frontend, a Node.js/Express backend API, and a PostgreSQL database, providing a scalable and reliable full-stack solution.

---

## Software Stack

| Component         | Technology        | Details                                        |
| :---------------- | :---------------- | :--------------------------------------------- |
| **Frontend** | React             | UI framework for building the user interface.  |
| **Backend (BaaS)**| Supabase          | Backend-as-a-Service handling database and its APIs. |
| **Database** | PostgreSQL        | Relational database provided by Supabase.      |
| **Mapping** | MapLibre GL JS    | Frontend library for interactive maps.         |
|                   | Maptiler          | Map tiles, geocoding, and related map APIs.    |
| **Runtime** | Node.js           | JavaScript runtime environment.                |
| **Deployment** | Netlify           | Hosting platform for the frontend application. |

---

## Task Assignment

Each team member is responsible for testing their own components and features. Team members will assist each other as needed, but core testing responsibility lies with the feature owner.

### Back-End and Database

**Responsible:** Halil Ibas (Team Manager)

* **API Development:** Design and build the REST API using Node.js and Express.js to handle all business logic, data retrieval, and updates. This includes creating endpoints for spots, reviews, users and implementing the endpoints according to the specifications given by Martin.
* **Database Management:** Design and implement the PostgreSQL database schema. Responsible for creating and managing tables for users, spots, reviews, and busyness reports.
* **API-Frontend Collaboration:** Work closely with the front-end team to ensure the API provides the necessary data and functionality for all UI features.
* **Conflict Resolution and Progress Tracking:** Manage team communication and ensure steady technical and collaborative progress throughout the project. Address any interpersonal or project-related conflicts promptly through open discussion and consensus, involving the faculty advisor if needed. Track development milestones, GitHub activity, and deadlines to keep the team aligned and maintain consistent progress toward project goals.

### Front-End

**Responsible:** Ariana Lapaix

* **Front-End Architecture:** Lead the development of the front-end using React.js, designing a responsive, mobile-first user interface.
* **UI/UX and Component Development:** Implement the visual design using a framework like Material-UI or Tailwind. Develop reusable React components for core features such as detailed spot profiles, review forms, and search filters.
* **Interactive Map Implementation:** Implement a map UI component, focusing solely on the front end design (visual display and user interactions). Will work closely with Martin to ensure mapping is accurate and handles all mapping logic and data integration.
* **Routing and State Management:** Set up client-side routing using React Router and manage application state to ensure a smooth single-page application (SPA) experience.

### User Review and Busyness Reporting

**Responsible:** Anixon Soney

* **User Review and Data Management:** Oversee the management of user reviews and feedback within the system. Ensure that reviews remain anonymous and adhere to community guidelines. Implement backend logic to allow moderation of flagged or inappropriate reviews and posts, ensuring data accuracy and integrity.
* **Busyness Reporting and Validation:** Implement a real-time busyness reporting feature that allows users to submit quick crowd level updates for study spots. Develop a validation system to detect potentially conflicting or malicious reports by tracking multiple submissions from the same location, flagging outlier data that deviates from recent reports, and using time-decay algorithms to prioritize newer information.
* **Feature Development:** Contribute to both front-end and back-end development as needed, assisting with feature implementation, bug fixes, and overall system polish.
* **Deployment and CI/CD:** Set up and manage the deployment pipeline. This includes configuring GitHub Actions for automated testing and deployment, deploying the React frontend to Vercel, and deploying the Node.js backend and PostgreSQL database to a cloud Platform-as-a-Service (PaaS) like Heroku or Render.

### Location and Mapping Feature Implementation

**Responsible:** Martin Amoamah

* **Front-End Collaboration:** Work closely with Ariana to ensure that all mapping and location-based code logic, data and features are fully integrated into the UI and optimized for mobile-first responsiveness.
* **Back-End Collaboration:** Works closely with Halil to specify requirements for location-related endpoints and design API endpoints that handle coordinates, map data, and spot submissions.
* **Pin Placement & Location Submission:** Build functionality that allows users or administrators to place pins on the map to suggest or add new study locations, including form handling and validation for each submission.
* **Location-Based Suggestions:** Create intelligent suggestion logic that recommends study spots to users based on proximity, user preferences, past behavior, or filters such as noise level and outlet availability.
* **Location Tracking Implementation:** Implement location tracking using access point information or other mechanisms to estimate user position within the app while maintaining accuracy and performance.
