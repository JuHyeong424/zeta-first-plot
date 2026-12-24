// 제타 편집 화면의 구조(탭, 입력 칸 이름, 글자 수, 자동 저장)만 본뜬 연습 화면. 내용은 지어낸 것이다.
import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';

const TABS = ['프롬프트', '설정집', '스타일', '플러그인', '에피소드', '소개', '설정'];
const PLOT = location.pathname;
const load = () => JSON.parse(localStorage.getItem(PLOT) ?? '{"lines":[],"char":0,"cover":0}');

const Setting = ({ name, help }) => (
  <div className="card" data-setting={name}><div><div><span>{name}</span>{help && <button className="help">?</button>}</div><p>설명</p></div><button className="toggle">켜기</button></div>
);

function App() {
  const [tab, setTab] = useState('프롬프트');
  const [draft, setDraft] = useState(load);
  const [message, setMessage] = useState('');
  const [modal, setModal] = useState(null);
  const [example, setExample] = useState(false);
  const [playing, setPlaying] = useState(false);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) return void (first.current = false);
    const timer = setTimeout(() => localStorage.setItem(PLOT, JSON.stringify(draft)), 300);
    return () => clearTimeout(timer);
  }, [draft]);
  const bind = (name) => ({ name, value: draft[name] ?? '', onChange: (e) => { const { value } = e.target; setDraft((d) => ({ ...d, [name]: value })); } });
  // 실제 제타처럼 등록하지 않은 글도 글자 수에 넣는다.
  const length = draft.lines.join('').length + message.length;
  return (
    <main>
      <nav><button onClick={() => (window.published = true)}>발행</button><button aria-label="테스트 플레이" aria-selected={playing} onClick={() => setPlaying(true)}>▷</button></nav>
      <div role="tablist">{TABS.map((name) => <button role="tab" key={name} aria-selected={tab === name} onClick={() => setTab(name)}>{name}</button>)}</div>
      {tab === '프롬프트' && <section>
        <h3>제목</h3><input {...bind('name')} /><h3>설명</h3><textarea {...bind('longDescription')} />
        <h3>내레이터</h3><textarea {...bind('narrator')} />
        <button className="up" onClick={() => setModal('char')}><b>{draft.char}/5</b><br />캐릭터 이미지</button>
        <h3>이름</h3><input {...bind('characters.0.name')} /><h3>설명</h3><textarea {...bind('characters.0.description')} /><button className="example" onClick={() => setExample(true)}>상황 예시 추가</button>
      </section>}
      {tab === '에피소드' && <section><p>{length}/1,500자</p>{draft.lines.map((line) => <p key={line}>{line}</p>)}
        <div className="compose"><button>내레이터</button><div><textarea name="message" value={message} onChange={(e) => setMessage(e.target.value)} /></div>
          <div><button>{'{{user}}'}</button><button>*</button><button id="send" disabled={!message} onClick={() => { setDraft((d) => ({ ...d, lines: [...d.lines, message] })); setMessage(''); }}>↑</button></div></div></section>}
      {tab === '소개' && <section><button className="up" onClick={() => setModal('cover')}><b>{draft.cover}/10</b><br />커버 이미지</button><textarea {...bind('shortDescription')} /></section>}
      {tab === '설정' && <section><div className="card"><div><p>다른 유저들에게 공개</p><p>공개로 등록하면 다시 비공개로 바꿀 수 없어요</p></div><button>on</button></div></section>}
      {tab === '스타일' && <section><Setting name="분위기" /><Setting name="난이도" /></section>}
      {tab === '플러그인' && <section><Setting name="퀘스트" help /><Setting name="BGM" help /></section>}
      {example && <div className="modal wide"><div><button onClick={() => setExample(false)}>확인</button><textarea name="message" /></div></div>}
      {modal && <div className="modal"><div><button onClick={() => { setDraft((d) => ({ ...d, [modal]: d[modal] + 1 })); setModal(null); }}>기기에서 가져오기</button></div></div>}
    </main>
  );
}
createRoot(document.getElementById('root')).render(<App />);
