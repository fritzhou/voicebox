# VoiceBox

Complaint and Suggestion Management System

VoiceBox is a web-based and mobile application complaint and suggestion management system developed for Lourdes College TVL students.

The system allows students to submit complaints, suggestions, concerns, and feedback online. It also allows users to track their submissions while authorized personnel can review and manage them through the system.

Website: https://voicebox.sbs/


## About the Project

VoiceBox was developed as a TVL-ICT capstone project at Lourdes College.

The purpose of the system is to provide students with an easier and more accessible way to submit complaints and suggestions without depending only on paper forms or face-to-face communication.

Students can use VoiceBox in the browser or install it on their device as a Progressive Web App.


## Main Features

- Submit complaints
- Submit suggestions
- Track submitted complaints and suggestions
- User accounts and profiles
- Submission status updates
- Web portal
- Installable Progressive Web App (PWA)
- Administrative dashboard
- User management
- Complaint and suggestion management
- Public submission statistics


## Web Version

The VoiceBox web portal can be accessed at:

https://voicebox.sbs/

Students can use the website directly through a supported browser.


## Installing VoiceBox

VoiceBox is a PWA, so there is no separate download. Open https://voicebox.sbs/ and choose **Install VoiceBox**, or use your browser's *Install app* / *Add to Home Screen* option.


## Technologies Used

### Frontend

- HTML
- CSS
- JavaScript

### Backend and Database

- Supabase
- PostgreSQL
- Supabase JavaScript Client

### Hosting and Domain Services

- Cloudflare
- Hostinger

### Version Control

- Git
- GitHub


## Progressive Web App (PWA)

The authenticated app and all authentication pages can be installed on a phone or desktop from the browser. The install button also appears on the landing page, which itself is not cached by the app. The public landing page (`index.html`) is not part of the PWA.

- `manifest.webmanifest`: app name, icons, start page (`login.html`), standalone display, shortcuts
- `sw.js`: service worker (caches the app shell, offline fallback, never caches Supabase data)
- `pwa.js` / `pwa.css`: service worker registration, install button, update and offline notices
- `offline.html`: shown when a page is not available offline
- `icons/`: app icons (any, maskable, Apple touch icon)

To release a change, edit the files and bump `VERSION` in `sw.js` so installed apps update.
