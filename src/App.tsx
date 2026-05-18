import { useState } from 'react';
import './App.css';
import AddQuestionPage from './pages/AddQuestionPage';
import QuestionListPage from './pages/QuestionListPage';
import ReviewPage from './pages/ReviewPage';
import ReportPage from './pages/ReportPage';
import SettingsPage from './pages/SettingsPage';

function App() {
  const [activeTab, setActiveTab] = useState<'add' | 'list' | 'review' | 'report' | 'settings'>('add');

  return (
    <div className="app">
      <div className="app-header">
        <h1>📚 AI错题智能归纳助手</h1>
      </div>

      <div className="app-tabs">
        <button
          className={`tab ${activeTab === 'add' ? 'active' : ''}`}
          onClick={() => setActiveTab('add')}
        >
          ✏️ 录入错题
        </button>
        <button
          className={`tab ${activeTab === 'list' ? 'active' : ''}`}
          onClick={() => setActiveTab('list')}
        >
          📖 错题本
        </button>
        <button
          className={`tab ${activeTab === 'review' ? 'active' : ''}`}
          onClick={() => setActiveTab('review')}
        >
          🔄 复习
        </button>
        <button
          className={`tab ${activeTab === 'report' ? 'active' : ''}`}
          onClick={() => setActiveTab('report')}
        >
          📊 报告
        </button>
        <button
          className={`tab ${activeTab === 'settings' ? 'active' : ''}`}
          onClick={() => setActiveTab('settings')}
        >
          ⚙️ 设置
        </button>
      </div>

      <div className="app-content">
        {activeTab === 'add' && <AddQuestionPage />}
        {activeTab === 'list' && <QuestionListPage />}
        {activeTab === 'review' && <ReviewPage />}
        {activeTab === 'report' && <ReportPage />}
        {activeTab === 'settings' && <SettingsPage />}
      </div>
    </div>
  );
}

export default App;
