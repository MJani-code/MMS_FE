/* eslint-env node */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const babel = require('@babel/core');
const compiler = require('vue-template-compiler');
const Vue = require('vue');
const Vuex = require('vuex');

Vue.use(Vuex);

function loadModule(filename, overrides = {}) {
  const file = path.join(__dirname, '..', filename);
  const source = fs.readFileSync(file, 'utf8');
  const script = filename.endsWith('.vue')
    ? compiler.parseComponent(source).script.content
    : source;
  const code = babel.transformSync(script, {
    configFile: false,
    plugins: ['@babel/plugin-transform-modules-commonjs']
  }).code;
  const module = { exports: {} };
  vm.runInThisContext(`(function (require, module, exports) { ${code}\n})`, {
    filename: file
  })(
    (name) => (name in overrides ? overrides[name] : require(name)),
    module,
    module.exports
  );
  return module.exports;
}

function deferred() {
  let resolve;
  const promise = new Promise((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

function createStore(post) {
  const taskModule = loadModule('store/task/tasks.js', {
    '@/api/apiHelper': { APIPOST: post }
  });
  return new Vuex.Store({
    state: { token: 'test' },
    modules: {
      task: {
        namespaced: true,
        modules: { tasks: { ...taskModule, namespaced: true } }
      }
    }
  });
}

function response(ids, count = ids.length) {
  return {
    data: {
      status: 200,
      data: ids.map((id) => ({ id })),
      pagination: { totalCount: count }
    }
  };
}

test('a later page response cannot be overwritten by an older request', async () => {
  const requests = [];
  const store = createStore((_endpoint, payload) => {
    const request = deferred();
    requests.push({ ...request, payload });
    return request.promise;
  });
  const first = store.dispatch('task/tasks/fetchTask', {
    statusId: '1',
    page: 1,
    itemsPerPage: 10,
    filters: { city: 'Pecs' }
  });
  const second = store.dispatch('task/tasks/fetchTask', {
    statusId: '1',
    page: 2,
    itemsPerPage: 10,
    filters: { city: 'Pecs' }
  });
  requests[1].resolve(response([11, 12], 12));
  await second;
  requests[0].resolve(response([1, 2], 12));
  assert.equal((await first).stale, true);
  assert.deepEqual(
    store.state.task.tasks.tasksByStatus['1'].map((t) => t.id),
    [11, 12]
  );
  assert.equal(requests[1].payload.filters.city, 'Pecs');
});

test('search counts use all matches and stale searches cannot replace newer counts', async () => {
  const requests = [];
  const store = createStore((_endpoint, payload) => {
    const request = deferred();
    requests.push({ ...request, payload });
    return request.promise;
  });
  store.commit('task/tasks/SET_STATUS_GROUPS', { 1: {}, 2: {} });
  const old = store.dispatch('task/tasks/setSearchText', 'old');
  const current = store.dispatch('task/tasks/setSearchText', 'new');
  requests[1].resolve({
    data: { status: 200, data: [{ statusId: 1, count: 42 }] }
  });
  await current;
  requests[0].resolve({
    data: { status: 200, data: [{ statusId: 2, count: 99 }] }
  });
  assert.equal((await old).stale, true);
  assert.equal(requests[1].payload.countsOnly, true);
  assert.equal(store.state.task.tasks.serverItemLengthByStatus['1'].count, 42);
  assert.equal(store.state.task.tasks.serverItemLengthByStatus['2'].count, 0);
  assert.equal(store.state.task.tasks.searchCounts['1'], 42);
  assert.deepEqual(Object.keys(store.state.task.tasks.statusGroups), [
    '1',
    '2'
  ]);
});

test('changing search invalidates pending page requests', async () => {
  const requests = [];
  const store = createStore((_endpoint, payload) => {
    const request = deferred();
    requests.push({ ...request, payload });
    return request.promise;
  });
  const page = store.dispatch('task/tasks/fetchTask', {
    statusId: '1',
    page: 2,
    itemsPerPage: 10
  });
  const search = store.dispatch('task/tasks/setSearchText', 'new');
  requests[1].resolve({ data: { status: 200, data: [] } });
  await search;
  requests[0].resolve(response([11], 11));
  assert.equal((await page).stale, true);
  assert.equal(store.state.task.tasks.tasksByStatus['1'], undefined);
  assert.equal(store.getters['task/tasks/isStatusLoading']('1'), false);
});

test('a later count refresh wins even when the search text is unchanged', async () => {
  const requests = [];
  const store = createStore(() => {
    const request = deferred();
    requests.push(request);
    return request.promise;
  });
  store.commit('task/tasks/SET_STATUS_GROUPS', { 1: {} });
  const old = store.dispatch('task/tasks/setSearchText', 'same');
  const current = store.dispatch('task/tasks/setSearchText', 'same');
  requests[1].resolve({
    data: { status: 200, data: [{ statusId: 1, count: 10 }] }
  });
  await current;
  requests[0].resolve({
    data: { status: 200, data: [{ statusId: 1, count: 9 }] }
  });
  assert.equal((await old).stale, true);
  assert.equal(store.state.task.tasks.serverItemLengthByStatus['1'].count, 10);
});

test('panels load on opening and search changes, not on closing', async () => {
  const calls = [];
  const store = createStore((_endpoint, payload) => {
    calls.push(payload);
    return Promise.resolve(
      payload.countsOnly
        ? { data: { status: 200, data: [] } }
        : response([1], 1)
    );
  });
  const component = loadModule('components/Fields/AccordionField.vue').default;
  const panel = new Vue({
    ...component,
    store,
    propsData: { statusId: '1', isExpanded: false }
  });
  panel.isExpanded = true;
  await Vue.nextTick();
  await Vue.nextTick();
  assert.equal(calls.filter((call) => !call.countsOnly).length, 1);
  await store.dispatch('task/tasks/setSearchText', 'query');
  await Vue.nextTick();
  assert.equal(calls.filter((call) => !call.countsOnly).length, 2);
  panel.isExpanded = false;
  await Vue.nextTick();
  assert.equal(calls.filter((call) => !call.countsOnly).length, 2);
  panel.isExpanded = true;
  await Vue.nextTick();
  store.commit('task/tasks/REFRESH_TASK_PANELS');
  await Vue.nextTick();
  assert.equal(calls.filter((call) => !call.countsOnly).length, 4);
  panel.$destroy();
});

test('column filters stay local to their panel and reset its page', async () => {
  const calls = [];
  const store = createStore((_endpoint, payload) => {
    calls.push(payload);
    return Promise.resolve(response([1], 1));
  });
  const component = loadModule('components/Fields/AccordionField.vue').default;
  const panel = new Vue({
    ...component,
    store,
    propsData: { statusId: '2', isExpanded: true }
  });
  panel.page = 3;
  await panel.handleFiltersChange({ city: 'Pecs' });
  assert.equal(panel.page, 1);
  assert.equal(calls[0].filters.city, 'Pecs');
  assert.equal(store.state.task.tasks.filters.city, undefined);
  const otherPanel = new Vue({
    ...component,
    store,
    propsData: { statusId: '3', isExpanded: true }
  });
  await otherPanel.handlePageChange(2);
  assert.equal(calls[1].filters.city, undefined);
  assert.equal(calls[1].page, 2);
  otherPanel.$destroy();
  panel.$destroy();
});

test('moving the last filtered task keeps the status panel available', () => {
  const store = createStore(() => Promise.resolve(response([])));
  store.commit('task/tasks/SET_STATUS_GROUPS', { 1: { count: 1 } });
  store.commit('task/tasks/SET_SERVER_ITEM_LENGTH', {
    data: { 1: { count: 1 } }
  });
  store.commit('task/tasks/SET_TASKS_FOR_STATUS', {
    statusId: '1',
    tasks: [{ id: 1 }]
  });
  store.commit('task/tasks/MOVE_TASK_TO_STATUS', {
    taskId: 1,
    toStatusId: '2',
    updatedTask: { id: 1 }
  });
  assert.ok(store.state.task.tasks.statusGroups['1']);
  assert.ok(store.state.task.tasks.statusGroups['2']);
  assert.equal(store.state.task.tasks.serverItemLengthByStatus['1'].count, 0);
});
