/** Signs in through the API's GitHub Device Flow against the mock GitHub, and returns the session cookie. */
async function signIn(base, clientId = 'e2e-user') {
  const post = (route, body) => fetch(`${base}${route}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body ?? {}) });
  await post('/auth/github-client', { clientId });
  const started = await (await post('/auth/github/device')).json();
  for (let attempt = 0; attempt < 15; attempt++) {
    await new Promise((resolve) => setTimeout(resolve, 1100));
    const response = await post('/auth/github/poll', { flowId: started.flowId });
    const body = await response.json();
    if (body.status === 'ok') return response.headers.get('set-cookie').split(';')[0];
  }
  throw new Error('The mock GitHub never approved the sign-in.');
}

module.exports = { signIn };
