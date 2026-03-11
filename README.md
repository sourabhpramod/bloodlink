
---

## PART 7: Full API Reference for Your Frontend

### Auth (no token needed)
| Method | URL | Body |
|---|---|---|
| POST | `/api/auth/donor/register` | `{ email, password }` |
| POST | `/api/auth/donor/login` | `{ email, password }` |
| POST | `/api/auth/hospital/register` | `{ email, password }` |
| POST | `/api/auth/hospital/login` | `{ email, password }` |

> Login response includes `onboarding_done: true/false` — use this to route to `/onboarding` or `/dashboard`

---

### Donor (Bearer token required)
| Method | URL | Body / Notes |
|---|---|---|
| PUT | `/api/donors/profile` | `{ name, blood_group, age, weight, last_donation_date, longitude, latitude }` |
| GET | `/api/donors/profile` | Returns bio + `eligibility: { eligible, days_left }` |
| GET | `/api/donors/requests` | Returns matching request cards |
| PATCH | `/api/donors/requests/:id/respond` | `{ action: "accept" \| "decline" }` |

---

### Hospital (Bearer token required)
| Method | URL | Body / Notes |
|---|---|---|
| PUT | `/api/hospitals/profile` | `{ hospital_name, contact_number, longitude, latitude }` |
| POST | `/api/hospitals/requests` | `{ blood_group, urgency_level, units_needed, notes }` |
| GET | `/api/hospitals/requests` | Returns hospital's own cards with `status_label` |
| DELETE | `/api/hospitals/requests/:id` | Deletes the card |

---