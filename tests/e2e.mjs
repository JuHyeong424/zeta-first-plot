// 확장을 크로미움에 올리고 연습 화면에서 유저처럼 눌러 본다. 실제 제타에는 접속하지 않는다.
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { build } from 'esbuild';
import { chromium } from 'playwright';

const { outputFiles } = await build({ entryPoints: ['tests/mock.jsx'], bundle: true, write: false, jsx: 'transform', charset: 'utf8', define: { 'process.env.NODE_ENV': '"production"' } });
const style = `body{margin:0;background:#151516;color:#fff;font:15px system-ui}main{max-width:720px;padding:16px}[role=tablist]{display:flex;gap:20px;position:sticky;top:0;background:#151516;padding:16px 0}button{background:#333;color:#fff;border:0;padding:8px;border-radius:8px}[aria-selected=true]{background:#6728ff}input,textarea{width:100%;box-sizing:border-box;background:#212122;color:#fff;border:1px solid #444;padding:10px}textarea{height:110px}.up{width:140px;height:160px;border:1px dashed #6728ff}.compose{position:fixed;bottom:0;width:680px;background:#212122;padding:12px}.help{width:20px;padding:0}.toggle{width:52px}.modal{position:fixed;inset:0;display:grid;place-items:center;background:rgb(0 0 0/60%)}.modal>div{width:360px;padding:40px;background:#212122}.modal.wide>div{width:640px;height:560px}main{padding-bottom:600px}.card{margin-bottom:12px;display:flex;justify-content:space-between;background:#212122;padding:16px}`;
const html = `<!doctype html><meta charset="utf-8"><style>${style}</style><div id="root"></div><script>${outputFiles[0].text.replaceAll('</script', '<\\/script')}</script>`;

const dist = resolve('dist');
const context = await chromium.launchPersistentContext('', {
  executablePath: process.env.CHROMIUM_PATH,
  channel: process.env.CHROMIUM_PATH ? undefined : 'chromium',
  headless: true,
  viewport: { width: 1280, height: 800 },
  args: [`--disable-extensions-except=${dist}`, `--load-extension=${dist}`],
});
await context.route('https://zeta-ai.io/**', (route) => route.fulfill({ contentType: 'text/html', body: html }));
const errors = [];

async function open(id) {
  const page = await context.newPage();
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(`https://zeta-ai.io/ko/plots/${id}/edit`);
  const click = (name) => page.locator('#zeta-first-plot').getByRole('button', { name, exact: true }).click();
  const title = (text) => page.getByRole('heading', { name: text }).waitFor({ timeout: 6000 });
  const shot = (name) => (process.env.SHOTS ? page.waitForTimeout(250).then(() => page.screenshot({ path: `${process.env.SHOTS}/${name}.png` })) : null);
  return { page, click, title, shot };
}
const test = async (name, run) => { await run(); console.log('통과', name); };

await test('처음 만드는 사람이 다섯 단계를 끝까지 간다', async () => {
  const { page, click, title, shot } = await open('first');
  await title('플롯을 처음 만들어 보나요?');
  await shot('1-ask');
  await click('처음이에요');
  await shot('2-roadmap');
  await click('시작하기');
  await title('누가 나오나요?');
  await page.getByLabel('이름', { exact: true }).fill('수현');
  await page.getByLabel('어떤 사람인가요?').fill('말수가 적지만 약속은 꼭 지킨다.');
  await shot('3-who');
  await click('다음');
  await title('얼굴을 보여 주세요');
  assert.equal(await page.locator('[name="characters.0.name"]').inputValue(), '수현');
  assert.equal(await page.locator('[name="characters.0.description"]').inputValue(), '말수가 적지만 약속은 꼭 지킨다.');
  await page.getByText('아직 안 했어요').waitFor();
  await shot('4-image');
  await page.locator('.up').click(); // 어두운 막이 떠 있어도 제타 버튼이 눌려야 한다.
  await page.locator('.hole').waitFor({ state: 'hidden' }); // 사진 모달이 뜨면 막을 걷는다.
  await shot('4b-modal');
  await page.getByRole('button', { name: '기기에서 가져오기' }).click();
  await page.locator('.hole').waitFor({ state: 'visible' });
  await page.getByText('✓ 완료했어요').waitFor();
  await click('다음');
  await title('나와는 어떤 사이인가요?');
  await page.getByLabel('관계와 상황').fill('유저와 수현은 소꿉친구다.');
  await click('다음');
  await title('어떤 장면에서 시작하나요?');
  await page.getByLabel('첫 장면').fill('비가 쏟아지는 옥상이다.');
  await click('다음');
  await title('화살표를 눌러 등록해 주세요');
  assert.equal(await page.locator('[name="message"]').inputValue(), '*비가 쏟아지는 옥상이다.*');
  await page.waitForTimeout(700);
  await page.getByText('아직 안 했어요').waitFor(); // 입력 중인 글을 등록된 장면으로 세지 않는다.
  await shot('5-send');
  await page.locator('#send').click();
  await page.getByText('✓ 완료했어요').waitFor();
  await click('다음');
  await title('제목을 지어 주세요');
  await page.getByLabel('제목').fill('옥상의 약속');
  await page.keyboard.press('Enter');
  await title('표지를 골라 주세요');
  await page.locator('.up').click();
  await page.getByRole('button', { name: '기기에서 가져오기' }).click();
  await page.getByText('✓ 완료했어요').waitFor();
  await click('다음');
  await title('공개해도 괜찮을까요?');
  await shot('6-public');
  assert.ok(await page.getByRole('button', { name: '다음', exact: true }).isDisabled());
  for (const box of await page.getByRole('checkbox').all()) await box.check();
  await click('다음');
  await title('내 이야기를 플레이해 보세요');
  await click('다 했어요');
  await title('첫 플롯이 완성됐어요');
  await shot('7-done');
  await click('닫기');
  await click('첫 플롯 길잡이');
  await title('첫 플롯을 완성했어요');
  assert.equal(await page.locator('.roadmap .done').count(), 5);
  await shot('7b-roadmap');
  assert.equal(await page.evaluate(() => window.published), undefined, '발행은 유저만 누른다');
});

await test('새로고침해도 멈춘 단계부터 이어 간다', async () => {
  const { page, click, title } = await open('resume');
  await click('처음이에요');
  await click('시작하기');
  await page.getByLabel('이름', { exact: true }).fill('도윤');
  await click('다음');
  await title('얼굴을 보여 주세요');
  await page.waitForTimeout(500);
  await page.reload();
  await title('얼굴을 보여 주세요');
  await click('이전');
  assert.equal(await page.getByLabel('이름', { exact: true }).inputValue(), '도윤', '제타에 적힌 글을 다시 불러온다');
});

await test('둘러보기를 누르면 막이 걷히고 다시 이어 간다', async () => {
  const { page, click, title } = await open('browse');
  await click('처음이에요');
  await click('시작하기');
  await title('누가 나오나요?');
  await click('이 화면 직접 둘러보기');
  assert.ok(await page.locator('.hole').isHidden());
  await page.locator('[name="characters.0.name"]').fill('하린');
  await click('이어서 하기 · 필수 1/5');
  await title('누가 나오나요?');
  assert.equal(await page.getByLabel('이름', { exact: true }).inputValue(), '하린');
  await page.keyboard.press('Escape');
  assert.ok(await page.locator('.panel').isHidden());
});

await test('그사이 제타에서 고친 글은 말없이 덮어쓰지 않는다', async () => {
  const { page, click, title } = await open('conflict');
  await click('처음이에요');
  await click('시작하기');
  await page.getByLabel('이름', { exact: true }).fill('길잡이 이름');
  await page.locator('[name="characters.0.name"]').fill('직접 쓴 이름');
  await click('다음');
  await page.getByRole('alert').waitFor();
  assert.equal(await page.locator('[name="characters.0.name"]').inputValue(), '직접 쓴 이름');
  await click('방금 쓴 답');
  await title('얼굴을 보여 주세요');
  assert.equal(await page.locator('[name="characters.0.name"]').inputValue(), '길잡이 이름');
});

await test('등록하지 않은 장면이 사라지면 쓰는 단계로 돌아간다', async () => {
  const { page, click, title } = await open('unsent');
  await click('처음이에요');
  await page.locator('.roadmap button').nth(2).click();
  await page.getByLabel('첫 장면').fill('눈 내리는 역이다.');
  await click('다음');
  await title('화살표를 눌러 등록해 주세요');
  await page.reload();
  await title('어떤 장면에서 시작하나요?');
});

await test('등록한 장면이 있어도 새로 쓴 글은 등록해야 완료로 바뀐다', async () => {
  const { page, click, title } = await open('second-scene');
  await click('처음이에요');
  await page.locator('.roadmap button').nth(2).click();
  await page.getByLabel('첫 장면').fill('눈 내리는 역이다.');
  await click('다음');
  await title('화살표를 눌러 등록해 주세요');
  await page.locator('#send').click();
  await page.getByText('✓ 완료했어요').waitFor();
  await click('이전');
  await title('어떤 장면에서 시작하나요?');
  await page.getByLabel('첫 장면').fill('기차가 멈춘다.');
  await click('다음');
  await title('화살표를 눌러 등록해 주세요');
  await page.waitForTimeout(700);
  await page.getByText('아직 안 했어요').waitFor();
  await page.locator('#send').click();
  await page.getByText('✓ 완료했어요').waitFor();
});

await test('빠진 항목이 있으면 완성이라고 하지 않고 그 자리로 데려간다', async () => {
  const { page, click, title } = await open('missing');
  await click('처음이에요');
  await page.locator('.roadmap button').nth(4).click();
  await title('공개해도 괜찮을까요?');
  for (const box of await page.getByRole('checkbox').all()) await box.check();
  await click('다음');
  await click('다 했어요');
  await title('거의 다 왔어요');
  await click('첫 장면');
  await title('어떤 장면에서 시작하나요?');
});

await test('유저가 쓴 내용에 맞춰 문장을 추천한다', async () => {
  const { page, click, title, shot } = await open('suggest');
  await click('처음이에요');
  await click('시작하기');
  await page.getByLabel('이름', { exact: true }).fill('수현');
  const answer = page.getByLabel('어떤 사람인가요?');
  const chip = (name) => page.locator('#zeta-first-plot').getByRole('button', { name, exact: true });
  const pressed = (name) => page.locator('.chip[aria-pressed="true"]').filter({ hasText: name }).waitFor();
  const first = page.locator('.question .examples button').first();
  await answer.fill('성격이 나쁘다.');
  await click('추천 문장 보기');
  await pressed('못된');
  assert.equal(await page.locator('.chip[aria-pressed="true"]').count(), 1);
  await shot('8-suggest');
  const text = await first.innerText();
  await first.click();
  assert.equal(await answer.inputValue(), `성격이 나쁘다. ${text}`, '직접 쓴 글은 지우지 않는다');
  await page.waitForTimeout(500);
  await pressed('못된');
  await first.click();
  assert.ok((await answer.inputValue()).startsWith('성격이 나쁘다. ') && !(await answer.inputValue()).includes(text), '다시 고르면 바뀐다');
  await answer.fill('안 착하다.');
  await pressed('못된');
  await answer.fill('나쁘지 않다.');
  await page.getByText('어떤 느낌에 가까운가요?').waitFor();
  assert.equal(await page.locator('.question .examples button').count(), 0, '느낌을 모르면 아무 문장이나 보여주지 않는다');
  await shot('8b-unknown');
  await chip('조용한').click();
  assert.equal(await page.locator('.question .examples button').count(), 3);
  await click('다음');
  await title('얼굴을 보여 주세요');
  await click('나중에 할게요');
  await title('나와는 어떤 사이인가요?');
  await click('추천 문장 보기');
  await chip('학교').click();
  assert.match(await first.innerText(), /수현은 유저의 짝/, '이름과 조사를 맞춰 넣는다');
});

await test('목록은 한 번에 하나만 열린다', async () => {
  const { page, click } = await open('folders');
  await click('처음이에요');
  await click('세부 설정 고르기');
  await page.getByText('플레이 방식').click();
  assert.equal(await page.locator('details[open]').count(), 1);
  assert.equal(await page.locator('details[open] summary').innerText(), '플레이 방식');
});

await test('아쉬운 점을 쓰면 고칠 곳을 알려준다', async () => {
  const { page, click, title, shot } = await open('troubles');
  await click('처음이에요');
  await page.locator('[name="longDescription"]').fill('소꿉친구다.');
  await click('문제 고치기');
  await title('어떤 점이 아쉬웠나요?');
  await page.getByLabel('아쉬운 점').fill('가나다');
  await page.getByText('어떤 문제인지 잘 모르겠어요').waitFor();
  await page.getByLabel('아쉬운 점').fill('왜 내 캐릭터를 지가 움직여'); // 정해 둔 낱말이 없는 문장
  assert.equal(await page.locator('.question .examples button').first().innerText(), '내 행동을 마음대로 써요');
  await shot('11a-model');
  await page.getByLabel('아쉬운 점').fill('캐릭터 말투가 계속 달라져요');
  await shot('11-troubles');
  await page.locator('.question .examples button').first().click();
  await title('말투가 자꾸 바뀌어요');
  await page.getByText('지금 비어 있어요').waitFor();
  await shot('12-fixes');
  await page.getByRole('button', { name: /상황 예시/ }).last().click();
  await title('상황 예시 고치기');
  await page.waitForTimeout(300);
  const [hole, target] = await Promise.all([page.locator('.hole').boundingBox(), page.locator('.example').boundingBox()]);
  assert.ok(Math.abs(hole.width - target.width - 16) < 6);
  await shot('13-fix');
  // 버튼이 화면 아래에 반쯤 걸친 채로 창이 열려도 막을 걷고, 패널이 창을 가리지 않아야 한다.
  await page.locator('.example').evaluate((el) => window.scrollBy(0, el.getBoundingClientRect().top - innerHeight + 2));
  await page.locator('.example').evaluate((el) => el.click());
  await page.locator('.hole').waitFor({ state: 'hidden' });
  await page.waitForTimeout(200);
  const [dialog, panelBox] = await Promise.all([page.locator('.modal > div').boundingBox(), page.locator('.panel').boundingBox()]);
  assert.ok(panelBox.x >= dialog.x + dialog.width, '패널이 창과 겹치지 않는다');
  await shot('14-dialog');
  await click('고쳤어요');
  await page.getByText('제타 창이 아직 열려 있어요').waitFor();
  await page.getByRole('button', { name: '확인', exact: true }).click();
  await page.locator('.hole').waitFor({ state: 'visible' });
  await click('고쳤어요');
  await title('플레이해서 확인해 보세요');
  await page.locator('.hole').waitFor({ state: 'visible' });
  await shot('15-verify');
  await page.getByRole('button', { name: '테스트 플레이' }).click();
  await page.locator('.hole').waitFor({ state: 'hidden' });
  await page.locator('.panel[data-corner="bottom-left"]').waitFor();
  await click('아직 그래요');
  await title('캐릭터 설명 고치기');
  await click('고쳤어요');
  await click('아직 그래요');
  await page.getByText('알려드린 곳을 모두 고쳐 봤어요').waitFor();
  await shot('16-all');
});

await test('로드맵에 한 일이 표시되고, 쓴 내용이 있을 때만 문제 고치기가 보인다', async () => {
  const { page, click, shot } = await open('roadmap');
  await click('처음이에요');
  const fix = page.getByRole('button', { name: '문제 고치기' });
  assert.equal(await fix.count(), 0);
  await page.locator('[name="longDescription"]').fill('소꿉친구다.');
  await fix.waitFor();
  assert.ok(await page.locator('.roadmap li').nth(1).evaluate((el) => el.classList.contains('done')), '2단계가 완료로 바뀐다');
  await shot('17-roadmap');
});

await test('세부 설정을 골라 바로 이동한다', async () => {
  const { page, click, title, shot } = await open('extras');
  await click('처음이에요');
  await click('세부 설정 고르기');
  await title('무엇을 더 꾸며 볼까요?');
  await page.getByText('플레이 방식').click();
  await shot('9-extras');
  await page.getByRole('button', { name: /퀘스트/ }).click();
  await title('목표를 만들어 줄까요?');
  await page.waitForTimeout(300);
  const [hole, card] = await Promise.all([page.locator('.hole').boundingBox(), page.locator('[data-setting="퀘스트"]').boundingBox()]);
  assert.ok(Math.abs(hole.width - card.width - 16) < 6, '설정 상자 전체를 밝힌다');
  await shot('10-extra');
  await click('목록으로');
  await page.getByText('글의 분위기').click();
  assert.equal(await page.locator('details[open]').count(), 1);
  await page.getByRole('button', { name: /내레이터/ }).click();
  await page.getByLabel('내레이터').fill('소리를 자세히 묘사한다.');
  await click('적용하기');
  await title('무엇을 더 꾸며 볼까요?');
  assert.equal(await page.locator('[name="narrator"]').inputValue(), '소리를 자세히 묘사한다.');
});

await test('만들어 본 사람은 다음 플롯부터 묻지 않는다', async () => {
  const { click } = await open('experienced');
  await click('만들어 봤어요');
  const { page } = await open('experienced-2');
  await page.getByRole('button', { name: '첫 플롯 길잡이' }).waitFor();
  assert.ok(await page.locator('.panel').isHidden());
});

await test('편집 화면이 아니면 나타나지 않는다', async () => {
  const page = await context.newPage();
  await page.goto('https://zeta-ai.io/ko/plots/first/profile');
  await page.waitForTimeout(1200);
  assert.equal(await page.locator('#zeta-first-plot').count(), 0);
});

assert.deepEqual(errors, []);
await context.close();
