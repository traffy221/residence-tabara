/** Appelle une route de tâche automatique du site. `URL` est fournie par Netlify. */
export async function callCron(path) {
  const res = await fetch(new URL(path, process.env.URL), { headers: { authorization: `Bearer ${process.env.CRON_SECRET ?? ""}` } });
  if (!res.ok) throw new Error(`${path} : réponse ${res.status}`);
}
