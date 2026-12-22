Team photo for the team page ("The people behind BoardPrep").

Put ONE group photo here named team.jpg (landscape, about 2:1, around 1600 px wide):
the manager sitting in front, two students behind on the left and two behind on the right.

The dots and name tags sit on top of the photo. After adding it, open the team page with ?place=1 on the end
(http://localhost:3001/team?place=1), click each person's face, and read the x and y numbers at the bottom.
Then put those numbers in src/components/landing/teamData.ts (x and y), and set HAS_GROUP_PHOTO to true in
src/components/landing/TeamGroupPhoto.tsx. Until then the photo section stays off the page
(/team?demo=1 previews it with example-team.jpg).

Single portraits and bios for the ID badges: put the picture here, e.g. virat.jpg, then set
photo: "/team/virat.jpg" and bio: "..." for that person in src/components/landing/teamData.ts.
Keep a bio to about 150 characters so it fits the back of the badge.
