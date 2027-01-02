# Authentication Module

Built on the existing backend (`authController`, `middleware/auth.js`, `User` model, `/api/admin/users`).

## Endpoints
| Method | Endpoint | Access | Notes |
|---|---|---|---|
| POST | `/api/auth/register` `{name,email,password}` | public | always creates a **tourist**; returns the user (no token). 409 `EMAIL_IN_USE` |
| POST | `/api/auth/login` `{email,password}` | public | returns `{token,user}`; JWT `{sub}` valid 1 hour. 401 `INVALID_CREDENTIALS`, 403 `ACCOUNT_SUSPENDED` |
| GET | `/api/auth/me` | logged in | current user (name, email, role, status) |
| GET | `/api/auth/profile` | logged in | profile incl. `createdAt` |
| PUT | `/api/auth/profile` `{name}` | logged in | name only; role/email/status in the body are ignored |
| PUT | `/api/auth/password` `{currentPassword,newPassword}` | logged in | 400 `WRONG_PASSWORD`; new password 8–72 bytes |
| GET | `/api/admin/users` | admin | list/search users |
| PATCH | `/api/admin/users/:id/role` `{role}` | admin | cannot change own role |
| PATCH | `/api/admin/users/:id/status` `{status: active\|suspended}` | admin | cannot change own status |

Login and register are rate limited (10 failed logins / 15 min and 10 sign-ups / hour per IP).
Protected routes use `requireAuth` (reads the user from the database on every request, so role changes and
suspensions apply immediately) and `requireRole('admin')`.

## Roles
`tourist` (default) · `contributor` · `admin`. Only an admin can change a role. Create the first admin with:
```
cd backend
node scripts/createAdmin.js "Full Name" admin@example.com "StrongPassword1"
```

## Tests
`cd backend && npm test` – 16 tests using an in-memory stand-in for the database: registration rules, password hashing,
JWT checks (expired / forged / `alg:none` / deleted user), suspended accounts, role-based access (401 / 403 / 200),
role and status management, profile edits and password change.

## Frontend
`AuthProvider` + `useAuth()` (`user`, `login`, `register`, `logout`, `updateUser`), `<RequireAuth roles={[...]}>`,
`<UserMenu />`, pages `/login`, `/register`, `/profile`. The session (token + user) is stored in `localStorage`
(`nl_token`, `nl_user`) by `services/session.js`; other modules read it with `getToken()` / `getCurrentUser()`.

## Known limits (possible future work)
- Tokens last 1 hour and there is no refresh token; the UI logs the user out when the token expires.
- A password change does not invalidate tokens that were already issued.
- Tokens are kept in `localStorage`, so XSS protection (React escaping, no `dangerouslySetInnerHTML`) matters.
