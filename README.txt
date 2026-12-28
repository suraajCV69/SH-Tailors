SH TAILORS V2
=============

Open SETUP-GUIDE.txt first. It explains how to connect Supabase, configure WhatsApp/social links, create your private admin login, and publish with GitHub Pages.

Files:
- index.html / styles.css / app.js: public website
- fabrics.js: demo fallback catalogue
- site-config.js: Supabase connection and contact/social links
- admin.html / admin.css / admin.js: secure sign-in and catalogue editor
- supabase-schema.sql: database, access policies and image storage setup
- SETUP-GUIDE.txt: step-by-step setup and publishing instructions

Do not put a Supabase service_role/secret key in site-config.js.
