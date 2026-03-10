const rootEl = document.getElementById('app-root');

if (!rootEl) {
  throw new Error('Missing app root');
}

const page = rootEl.dataset.page;

const getJsonScript = (id, fallback) => {
  const el = document.getElementById(id);
  if (!el) return fallback;
  try {
    return JSON.parse(el.textContent);
  } catch {
    return fallback;
  }
};

const getCookie = (name) => {
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) return parts.pop().split(';').shift();
  return '';
};

function Frame({ title, subtitle, children }) {
  return (
    <section className="card">
      <div className="card-inner">
        <div className="brand">
          <span className="brand-badge">CL</span>
          <span>ChatLoop</span>
        </div>
        <h1>{title}</h1>
        <p className="subtitle">{subtitle}</p>
        {children}
      </div>
    </section>
  );
}

function LoginPage() {
  const props = getJsonScript('page-props', {});

  return (
    <Frame title="Welcome back" subtitle="Sign in to access your career assistant dashboard.">
      {props.error && <div className="notice notice-danger">{props.error}</div>}
      <form method="post" action="/login/">
        <input type="hidden" name="csrfmiddlewaretoken" value={getCookie('csrftoken')} />

        <div className="field">
          <label htmlFor="username">Username</label>
          <input id="username" name="username" defaultValue={props.username || ''} required />
        </div>

        <div className="field">
          <label htmlFor="password">Password</label>
          <input id="password" name="password" type="password" required />
        </div>

        <div className="actions">
          <button className="btn btn-primary" type="submit">Login</button>
          <a className="btn btn-ghost" href="/signup/">Create account</a>
        </div>
      </form>
    </Frame>
  );
}

function SignupPage() {
  const props = getJsonScript('page-props', {});
  const errors = Array.isArray(props.errors) ? props.errors : [];

  return (
    <Frame title="Create your account" subtitle="Set up your account to start receiving personalized guidance.">
      {errors.length > 0 && (
        <div className="notice notice-danger">
          {errors.map((e, i) => <div key={i}>{e}</div>)}
        </div>
      )}

      <form method="post" action="/signup/">
        <input type="hidden" name="csrfmiddlewaretoken" value={getCookie('csrftoken')} />

        <div className="field">
          <label htmlFor="username">Username</label>
          <input id="username" name="username" defaultValue={props.username || ''} required />
        </div>

        <div className="grid-2">
          <div className="field">
            <label htmlFor="password">Password</label>
            <input id="password" name="password" type="password" required />
          </div>

          <div className="field">
            <label htmlFor="confirm_password">Confirm Password</label>
            <input id="confirm_password" name="confirm_password" type="password" required />
          </div>
        </div>

        <div className="actions">
          <button className="btn btn-primary" type="submit">Sign up</button>
          <a className="btn btn-ghost" href="/login/">Already have an account</a>
        </div>
      </form>
    </Frame>
  );
}

function ProfileSetupPage() {
  const props = getJsonScript('page-props', {});
  const errors = Array.isArray(props.errors) ? props.errors : [];

  return (
    <Frame title="Complete your profile" subtitle="Add your academic context to personalize assistant recommendations.">
      {errors.length > 0 && (
        <div className="notice notice-danger">
          {errors.map((e, i) => <div key={i}>{e}</div>)}
        </div>
      )}

      <form method="post" action="/profile-setup/">
        <input type="hidden" name="csrfmiddlewaretoken" value={getCookie('csrftoken')} />

        <div className="field">
          <label htmlFor="competitive_exam">Competitive Exam</label>
          <input id="competitive_exam" name="competitive_exam" defaultValue={props.competitive_exam || ''} required />
        </div>

        <div className="grid-2">
          <div className="field">
            <label htmlFor="exam_score">Exam Score</label>
            <input id="exam_score" name="exam_score" type="number" defaultValue={props.exam_score || ''} required />
          </div>

          <div className="field">
            <label htmlFor="exam_rank">Exam Rank</label>
            <input id="exam_rank" name="exam_rank" type="number" defaultValue={props.exam_rank || ''} required />
          </div>
        </div>

        <div className="field">
          <label htmlFor="address">Address</label>
          <textarea id="address" name="address" rows="3" defaultValue={props.address || ''} required />
        </div>

        <div className="actions">
          <button className="btn btn-primary" type="submit">Save profile</button>
          <a className="btn btn-ghost" href="/chat/">Skip to chat</a>
        </div>
      </form>
    </Frame>
  );
}

function ChatPage() {
  const initialHistory = getJsonScript('chat-history', []);
  const [history, setHistory] = React.useState(Array.isArray(initialHistory) ? initialHistory : []);
  const [message, setMessage] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState('');
  const logRef = React.useRef(null);

  React.useEffect(() => {
    if (!logRef.current) return;
    logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [history, loading]);

  const sendMessage = async (event) => {
    event.preventDefault();

    const text = message.trim();
    if (!text || loading) return;

    setError('');
    setLoading(true);

    const optimistic = [...history, { role: 'user', content: text }];
    setHistory(optimistic);
    setMessage('');

    try {
      const response = await fetch('/chat/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'X-CSRFToken': getCookie('csrftoken')
        },
        body: new URLSearchParams({ message: text }).toString()
      });

      if (!response.ok) {
        throw new Error('Request failed');
      }

      const data = await response.json();

      setHistory((prev) => [...prev, { role: 'assistant', content: data.reply || 'No reply generated.' }]);
    } catch (e) {
      setError('Unable to fetch response. Please verify backend/API configuration.');
      setHistory(history);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="card chat-wrap">
      <div className="card-inner">
        <div className="brand">
          <span className="brand-badge">CL</span>
          <span>ChatLoop</span>
        </div>
        <h1>Career Assistant</h1>
        <p className="subtitle">Ask anything related to exams, admissions, and engineering career paths.</p>

        {error && <div className="notice notice-danger">{error}</div>}

        <div className="chat-log" ref={logRef}>
          {history.length === 0 && (
            <div className="notice notice-info">No messages yet. Start with your first question.</div>
          )}

          {history.map((item, index) => (
            <div className={`msg ${item.role === 'user' ? 'msg-user' : 'msg-assistant'}`} key={`${item.role}-${index}`}>
              <div className="bubble">{item.content}</div>
            </div>
          ))}

          {loading && (
            <div className="msg msg-assistant">
              <div className="bubble">Thinking…</div>
            </div>
          )}
        </div>

        <form className="chat-form" onSubmit={sendMessage}>
          <input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Type your message..."
          />
          <button className="btn btn-primary" type="submit" disabled={loading}>Send</button>
        </form>

        <div className="meta">Session keeps only the latest context to keep responses focused and fast.</div>
      </div>
    </section>
  );
}

const pageMap = {
  login: LoginPage,
  signup: SignupPage,
  profile_setup: ProfileSetupPage,
  chat: ChatPage
};

const ActivePage = pageMap[page] || LoginPage;
const root = ReactDOM.createRoot(rootEl);
root.render(<ActivePage />);
