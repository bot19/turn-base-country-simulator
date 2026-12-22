/** What all public roads, rail and buildings are worth, in % of GDP. */
export const PUBLIC_WORKS = 47;
/** Share of the gap closed each year as new doctors, nurses and teachers are hired. The same speed as `nextCare`. */
const HIRING_SPEED = 0.2;

/** Public works lost to sharing, in % of GDP: 1% more people leaves each with 1% less, until the ordinary budget, which grows with the economy, builds more. */
export const worksShared = (extraPeople: number) => (PUBLIC_WORKS * extraPeople) / 100;

/** % more people than hospitals and schools have staff for. `extraPeople` is this year's extra arrivals, in % of the population. */
export const nextCrowding = (crowding: number, extraPeople: number) => crowding * (1 - HIRING_SPEED) + extraPeople;

/** Education spending missing for each student, in % of GDP, when schools are that crowded. */
export const lessonsShared = (crowding: number, educationSpending: number) => (educationSpending * crowding) / 100;
