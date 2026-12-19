# Pencil You In
Online booking software for appointment-based businesses where a person provides a service: clinics, salons, tattoo studios, and therapists.

**Live demo:** https://demo.pencilyouin.app

<!-- TODO: GIF of the booking flow (pick provider → pick slot → confirm) -->


## Highlights
- **Race-condition safe** - in the instance that two people book the same provider and their bookings overlap, it is blocked on the database level with Postgres constraints, not on the application level.
- **Timezone-aware scheduling** - each business has its own timezone. Weekly hours are stored as wall-clock times, and bookings as exact instants. When slots are calculated, the weekly hours are converted to instants using the business timezone, so 9:00 always means 9:00 at the clinic, even across daylight saving time changes.
- **Tested slot generation** - slots are generated from weekly hours, using the service duration and the step between slots. Each candidate is checked against the provider's blackout dates and existing bookings, and slots that have already passed are hidden. Slot generation is a pure function, so it's easy to test: 23 tests cover it, including daylight saving changes and bookings that cross midnight.
- **Automated deployment pipeline** - every push to main triggers a GitHub Actions workflow that checks the code, runs the tests, builds the Docker image, migrates the database, then deploys it in a VPS. If any step fails, nothing goes live.


## The interesting problems
### Preventing double-booking
**The problem**\
If two customers try to book the same provider at the same time, nothing prevents the provider from getting double-booked. 

**Why the obvious approach fails**\
The straightforward way is to first run `SELECT` to see if the booking is free, and then `INSERT` if it is. That is two separate trips to the database, and there is a gap between them. If two customers try to book nearly at the same moment, it's possible for both checks to see the slots as free before either `INSERT` happens, and we get both bookings saved. 

**What I did instead** \
The database enforces the rule, with a Postgres exclusion constraint:

```sql
CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE "bookings"
  ADD CONSTRAINT "bookings_no_overlap"
  EXCLUDE USING gist (
    "provider_id" WITH =,
    tstzrange("starts_at", "ends_at", '[)') WITH &&
  )
  WHERE ("status" <> 'canceled');
```

When a booking is inserted, Postgres checks the table for 
- existing bookings with the same `provider_id`
- has a time range that overlaps the new one
- non canceled

If one exists, the insert is rejected. And if a matching booking is still in the middle of being saved by another request, Postgres makes the new insert wait until that one finishes, then rejects it. Only one of the two can ever succeed.

The '[)' means a booking's end time isn't included, so back-to-back appointments (one ending at 10:00, the next starting at 10:00) are allowed.

**How I know it works**\
![Two sessions booking the same slot](docs/images/race-condition.png)

Two sessions insert the same slot at the same time. Session B's insert waits
while A's transaction is open, and is rejected the moment A commits.

### Generating available slots

**The problem**\
Providers have different working hours, services have different durations, and bookings are added and canceled all the time. So a provider doesn't have a fixed list of slots, which times are open depends on the service being booked and what's already booked.

**Why the obvious approach fails**\
Pre-generating slots as rows in the database doesn't work. A 60-minute service needs different start times than a 30-minute one, and every schedule change would mean regenerating them.

**What I did instead** \
I calculate the slots on demand, each time someone views a provider's calendar, from their working hours, the service's duration, and the bookings at that moment. I then filter out slots that overlap existing bookings, days covered by a blackout, and times already in the past. 

Then slot generation calculation is separate from the database. it takes plain data in and returns slots, which is why its easy to test. 

**How the times fit together** \
First, the date is checked against blackouts. Both are clinic dates, so they can be compared directly. Then the possible slots are worked out from the weekly hours, which are clock times at the clinic, stored as minutes from midnight. Bookings are exact instants, so minutes can't be compared with them directly. The slots are converted to instants first, and compared as epoch milliseconds. Finally, slots that have already started are removed.

### Timezones
**The problem**\
A booking saved as just a date and a clock time is ambiguous. "9:00 on December 14" is a different moment in New York than in Manila, and around daylight saving changes, some clock times happen twice or not at all. A customer booking from another timezone could easily show up at the wrong time.

**Why the obvious approach fails**\
The common advice is to store everything in UTC. That works for bookings, but not for weekly hours.
- Say Dr. Santos works from 9:00 every Monday in New York. 
- In December, that's 14:00 UTC, so we store 14:00 UTC. 
- In March, New York switches to daylight saving time, and 14:00 UTC becomes 10:00 in New York. 
- Her schedule has moved by an hour, and nobody changed anything.

**What I did instead**\
I store each kind of time the way it behaves:

- **Bookings** happen once, so they're stored as exact instants (`timestamptz`).
- **Weekly hours** repeat, so they're stored as clock times ("09:00"), together with the business timezone.

The weekly hours are only turned into exact instants when slots are generated for a specific date. That way, 9:00 always means 9:00 at the clinic, in winter and in summer. Times are only converted back to local clock times when they're shown to someone.

**How I know it works**\
The tests check the same 9:00 rule on both sides of a daylight saving change. On March 8, 2027 it becomes 14:00 UTC, and on March 15, after the change, it becomes 13:00 UTC.

<!--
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
Known limitations, and what youd change at scale.
-->
