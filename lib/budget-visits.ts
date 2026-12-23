// Una semana cuenta 4,32 veces en el mes.
export const calculateEffectiveVisits = (visits: number, type: string) => {
    if (type === "week") {
        return visits * 4.32;
    }
    return visits;
};
