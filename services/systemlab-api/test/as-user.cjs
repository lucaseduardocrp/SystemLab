// The record store is scoped to the signed-in user of the request; service tests run as this one.
const { requestContext } = require('../dist/systemlab-api/src/auth/request-context.js');

const TEST_USER = { id: '00000000-0000-4000-8000-000000000001', githubId: '1', login: 'tester', name: 'Tester', avatarUrl: null };
requestContext.enterWith({ user: TEST_USER });

module.exports = { TEST_USER, requestContext };
