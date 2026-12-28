import { BUSES } from '#city/facts';
/* What a city says of its bus operators: BUSES.operators in its facts.js, where `*` stands for all that are not listed. No drawing here. */
const NOBODY = {}, of = (op, buses) => buses.operators[op] ?? buses.operators['*'] ?? NOBODY;
/** The color of a line's buses. */
export const busColor = (op, line, buses = BUSES) => of(op, buses).lines?.[line] ?? of(op, buses).color;
/** Every color a city's buses can have. */
export const paints = (buses = BUSES) => Object.values(buses.operators).flatMap(o => [o.color, ...Object.values(o.lines ?? {})]);
/** The color behind a line's number on the panels. */
export const busMark = (op, buses = BUSES) => of(op, buses).mark ?? of(op, buses).color;
/** Whether a line runs long buses with a joint. The timetable does not say, so this is a visual approximation. */
export const isLong = (op, line, buses = BUSES) => !!of(op, buses).long?.includes(line);
/** Whether buses of an operator can be boarded: some leave the city. */
export const boardable = (op, buses = BUSES) => !of(op, buses).closed;
