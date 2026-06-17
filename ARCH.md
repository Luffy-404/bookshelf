# ARCH.md

## Project Status

Bookshelf is a Final Year Project built using:

* Next.js
* TypeScript
* Tailwind CSS
* Prisma
* NextAuth
* RBAC (Role Based Access Control)

The current architecture is considered STABLE.

---

## Authentication Architecture

Single Authentication System

Roles:

* ADMIN
* CUSTOMER

Authentication Provider:

* NextAuth

Do NOT:

* Create a second authentication system
* Replace NextAuth
* Modify session architecture
* Modify role architecture

---

## Admin Routes

/admin/login
/admin/dashboard
/admin/books
/admin/orders
/admin/users
/admin/settings

Protected using middleware.

Do NOT:

* Rename routes
* Move routes
* Change middleware logic

---

## Customer Routes

/
/shop
/profile
/orders
/cart
/login
/register

Do NOT change URLs.

---

## Database

Core entities:

Users
Books
Categories
Orders
OrderItems

Do NOT:

* Rename tables
* Rename Prisma models
* Remove fields

Only additive changes are allowed.

---

## Existing Features

Completed:

* Authentication
* Role Protection
* Customer Orders
* Admin Dashboard
* Books CRUD foundation
* Order Tracking

Must remain functional after any UI changes.

---

## Rule

UI improvements are allowed.

Architecture changes are NOT allowed.

No routing changes.
No authentication changes.
No database schema breaking changes.
