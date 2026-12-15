# Pencil You In
Online booking software for appointment-based businesses where a person provides a service: clinics, salons, tattoo studios, and therapists.

**Live demo:** https://demo.pencilyouin.app

<!-- TODO: GIF of the booking flow (pick provider → pick slot → confirm) -->


## Highlights
- **Race-condition safe** - in the instance that two people book the same provider and their bookings overlap, it is blocked on the database level with Postgress constraints, not on the application level.
- **Timezone-aware scheduling** - each business has its own timezone. Weekly hours are stored as wall-clock times, and bookings as exact instants. When slots are calculated, the weekly hours are converted to instants using the business timezone, so 9:00 always means 9:00 at the clinic, even across daylight saving time changes.
- **Tested slot generation** - slots are generated from weekly hours, using the service duration and the step between slots. Each candidate is checked against the provider's blackout dates and existing bookings, and slots that have already passed are hidden. Slot generation is a pure function, so it's easy to test: 23 tests cover it, including daylight saving changes and bookings that cross midnight.
- **Automated deployment pipeline** - every push to main triggers a GitHub Actions workflow that checks the code, runs the tests, builds the Docker image, migrates the database, then deploys it in a VPS. If any step fails, nothing goes live.


## The interesting problems
### Preventing double-booking

### Generating available slots
### Timezones
Each one: the problem, the naive approach and why it fails,
what you did instead, and how you proved it works.

## Architecture
A diagram: browser → Caddy → Next.js → Neon, plus the CI/CD pipeline.

## Data model
The schema diagram, plus a few key decisions.

## Tech stack
A short table: each choice, and one line on why.

## Testing
What's tested and how to run it.

## Running locally
The few commands to get it running.

## Deployment
A short summary, linking to deploy/README.md for details.

## Trade-offs and what I'd do next
Known limitations, and what you'd change at scale.
