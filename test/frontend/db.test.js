import {afterEach, expect, it, vi} from 'vitest';
import localforage from 'localforage';
import {checkDb, checkResultInBackend, getNextAvailableIndex} from 'static/src/db';
import {doSearch} from 'static/src/apifetch';

vi.mock('static/src/dom', () => ({}));
vi.mock('static/src/apifetch', () => ({doSearch: vi.fn()}));
vi.mock('localforage', () => ({
  default: {
    config: vi.fn(), getItem: vi.fn(), setItem: vi.fn(),
    iterate: vi.fn(), keys: vi.fn(),
  },
}));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

it('写入默认链接失败时保留重试机会', async () => {
  localforage.getItem.mockResolvedValue(null);
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json([{title: '测试'}])));
  localforage.setItem.mockRejectedValue(new Error('写入失败'));
  await expect(checkDb()).rejects.toThrow('写入失败');
  expect(localforage.setItem).not.toHaveBeenCalledWith('init-visit', true);
});

it('忽略状态键并重用空闲索引', async () => {
  localforage.keys.mockResolvedValue(['init-visit', '2', '0']);
  expect(await getNextAvailableIndex()).toBe(1);
});

it('仅提交启用检查的 GET 链接并保留原索引', async () => {
  const link = {check_method: 'get', search_url: 'https://example.org/{w}', not_found_text: '空'};
  localforage.iterate.mockImplementation(visit => {
    visit(true, 'init-visit');
    visit({...link, need_check: false}, '0');
    visit({...link, check_method: 'post'}, '1');
    visit(link, '2');
  });
  doSearch.mockResolvedValue(Response.json({}));
  await checkResultInBackend('test');
  expect(doSearch).toHaveBeenCalledWith([
    {...link, url_index: '2', search_url: 'https://example.org/test'},
  ]);
});
