// Most Read This Week (Jake 11/2): replaces From the Stands on the homepage
// whenever Jake has no photo from the last 7 days. The list is set by hand
// from the Monday diagnostic (Google Search Console top pages), most read
// first, so it points homepage readers at the pages that earn the most.
// Updated 2026-12-05 for the weekend: the slots the 11/16-11/22 list gave to
// past games (49ers-Vikings in Mexico City, Miami's camo, FSU turquoise) now
// go to what readers are looking for this weekend, NFL Week 13 and the teams
// playing Sunday 12/6, the conference title games, the NBA Cup quarterfinals,
// the Hometown Remix schedule and college basketball, with the evergreen top
// earners (Lions, Bears, Bengals, Steelers, Texans schedules) kept. The page
// drops anything already shown above it and shows the first six left, so
// keep more than six here. Re-rank from GA4 at the Monday diagnostic.
export const MOST_READ: string[] = [
  "nfl-week-13-uniforms-2026",
  "college-football-conference-championship-uniforms-2026",
  "lions-uniform-schedule-2026",
  "bears-uniform-schedule-2026",
  "bengals-uniform-schedule-2026",
  "steelers-uniform-schedule-2026",
  "bills-uniform-schedule-2026",
  "nba-cup-quarterfinals-2026-jerseys-courts",
  "nhl-hometown-remix-jersey-schedule-debut-dates",
  "college-basketball-uniforms-2026-27",
  "texans-uniform-schedule-2026",
  "nfl-uniform-tracker-2026",
];
