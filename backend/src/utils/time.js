import dayjs from "dayjs";
import utc from "dayjs/plugin/utc.js";

dayjs.extend(utc);

export function isSessionActive(session, now = dayjs.utc()) {
  const sessionDate = dayjs.utc(session.date).format("YYYY-MM-DD");
  const start = dayjs.utc(`${sessionDate}T${session.startTime}:00Z`);
  const end = dayjs.utc(`${sessionDate}T${session.endTime}:00Z`);
  return now.isAfter(start.subtract(15, "minute")) && now.isBefore(end.add(15, "minute"));
}
