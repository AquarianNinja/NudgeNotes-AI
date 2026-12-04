# Screen index

The web app's screens, mapped to iPhone pages. The web build is the source of
truth (`app/(app)` pages and `docs/screenshots/`). Each iPhone page gets a
snapshot in light and dark mode through snapshot mode (`build.sh snap`).

| #  | iPhone page      | Web source                          | Notes                                                    |
|----|------------------|-------------------------------------|----------------------------------------------------------|
| 01 | Home             | `/home`, `home-light.png`           | Upcoming, needs your attention, past meetings             |
| 02 | Meetings         | `/meetings`                         | Library list with state badges                            |
| 03 | Meeting detail   | `/meetings/[id]`                    | Notes first, transcript below, evidence chips             |
| 04 | Transcript       | `/meetings/[id]/transcript`         | Segments with speakers, tap a chip to scroll and play     |
| 05 | Record           | `/record`, `recorder-dark.png`      | Consent dialog, timer, level meter, pause, bookmark, thought |
| 06 | Action Center    | `/actions`                          | Actions and deadlines, each with evidence                 |
| 07 | Settings         | `/settings/*`                       | Appearance, recording defaults, local data                |

## Dropped from the web app
Team Chat, Reports, Scheduler, Templates, Dictionary, Shared with me,
Import, Upcoming & bots, Processing, Recently Discarded. Reasons live in
`docs/BRIEF.md` under "Not in version one".
