import { useState, useRef } from 'react';
import { useAppStore } from '../store';

function SettingsPage() {
  const { apiKey, setApiKey, questions, exportData, importData } = useAppStore();
  const [inputKey, setInputKey] = useState(apiKey);
  const [showKey, setShowKey] = useState(false);
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSave = () => {
    setApiKey(inputKey.trim());
    alert('API Key 已保存！');
  };

  const handleExport = () => {
    const data = exportData();
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const timestamp = new Date().toISOString().slice(0, 10);
    a.download = `错题本备份_${timestamp}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImport = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      const success = importData(text);
      if (success) {
        setImportStatus(`成功导入数据！共合并了多条错题记录。`);
      } else {
        setImportStatus('导入失败：文件格式不正确，请检查备份文件。');
      }
      setTimeout(() => setImportStatus(null), 3000);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleClearAll = () => {
    if (questions.length === 0) {
      alert('没有可清空的数据。');
      return;
    }
    if (confirm(`确定要清空全部 ${questions.length} 条错题数据吗？此操作不可恢复！`)) {
      localStorage.removeItem('ai-wrong-question-storage');
      location.reload();
    }
  };

  return (
    <div className="page-container">
      <h2>设置</h2>

      {/* API Key 设置 */}
      <div style={{
        background: 'white',
        borderRadius: '12px',
        padding: '24px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
        maxWidth: '600px',
      }}>
        <h3 style={{ marginTop: 0, marginBottom: '20px' }}>DeepSeek API Key</h3>
        
        <div style={{ marginBottom: '20px' }}>
          <label style={{ display: 'block', marginBottom: '8px', color: '#374151', fontWeight: '500' }}>
            API Key
          </label>
          <div style={{ display: 'flex', gap: '12px' }}>
            <input
              type={showKey ? 'text' : 'password'}
              value={inputKey}
              onChange={(e) => setInputKey(e.target.value)}
              placeholder="请输入 DeepSeek API Key"
              style={{
                flex: 1,
                padding: '12px 16px',
                border: '1px solid #d1d5db',
                borderRadius: '8px',
                fontSize: '14px',
              }}
            />
            <button
              onClick={() => setShowKey(!showKey)}
              style={{
                padding: '12px 16px',
                border: '1px solid #d1d5db',
                background: 'white',
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '16px',
              }}
              title={showKey ? '隐藏' : '显示'}
            >
              {showKey ? '🙈' : '👁️'}
            </button>
          </div>
        </div>

        <button
          onClick={handleSave}
          style={{
            width: '100%',
            padding: '14px',
            background: '#3b82f6',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            fontSize: '16px',
            fontWeight: '600',
            cursor: 'pointer',
          }}
        >
          保存设置
        </button>

        <div style={{
          marginTop: '24px',
          padding: '16px',
          background: '#f9fafb',
          borderRadius: '8px',
          fontSize: '13px',
          color: '#6b7280',
        }}>
          <h4 style={{ margin: '0 0 8px 0', color: '#374151' }}>获取 API Key</h4>
          <p style={{ margin: '0 0 4px 0' }}>
            1. 访问 <a href="https://platform.deepseek.com/" target="_blank" rel="noopener noreferrer" style={{ color: '#3b82f6' }}>DeepSeek 开放平台</a>
          </p>
          <p style={{ margin: '0 0 4px 0' }}>2. 注册/登录账号</p>
          <p style={{ margin: '0 0 4px 0' }}>3. 在 API Keys 页面创建新的 Key</p>
          <p style={{ margin: 0 }}>4. 复制并粘贴到上方输入框</p>
        </div>
      </div>

      {/* 数据管理 */}
      <div style={{
        background: 'white',
        borderRadius: '12px',
        padding: '24px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
        maxWidth: '600px',
        marginTop: '20px',
      }}>
        <h3 style={{ marginTop: 0, marginBottom: '20px' }}>数据管理</h3>
        
        <div style={{ marginBottom: '16px' }}>
          <h4 style={{ margin: '0 0 8px 0', color: '#374151' }}>本地数据存储</h4>
          <p style={{ margin: 0, fontSize: '13px', color: '#6b7280' }}>
            所有数据都存储在你的浏览器本地，不会上传到任何服务器。
            <br />
            当前共有 <strong style={{ color: '#3b82f6' }}>{questions.length}</strong> 条错题记录。
          </p>
        </div>

        <div style={{ display: 'flex', gap: '12px', marginBottom: '16px' }}>
          <button
            onClick={handleExport}
            style={{
              flex: 1,
              padding: '14px',
              background: '#3b82f6',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              fontSize: '15px',
              fontWeight: '600',
              cursor: 'pointer',
            }}
          >
            导出备份
          </button>
          <button
            onClick={handleImport}
            style={{
              flex: 1,
              padding: '14px',
              background: '#8b5cf6',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              fontSize: '15px',
              fontWeight: '600',
              cursor: 'pointer',
            }}
          >
            导入备份
          </button>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json"
          onChange={handleFileChange}
          style={{ display: 'none' }}
        />

        {importStatus && (
          <div style={{
            padding: '12px',
            borderRadius: '8px',
            marginBottom: '16px',
            background: importStatus.includes('成功') ? '#d1fae5' : '#fee2e2',
            color: importStatus.includes('成功') ? '#065f46' : '#991b1b',
            fontSize: '14px',
            textAlign: 'center',
          }}>
            {importStatus}
          </div>
        )}

        <button
          onClick={handleClearAll}
          style={{
            width: '100%',
            padding: '14px',
            background: '#fef2f2',
            color: '#dc2626',
            border: '1px solid #fecaca',
            borderRadius: '8px',
            fontSize: '16px',
            fontWeight: '600',
            cursor: 'pointer',
          }}
        >
          清空所有数据
        </button>
      </div>

      {/* 关于 */}
      <div style={{
        background: 'white',
        borderRadius: '12px',
        padding: '24px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
        maxWidth: '600px',
        marginTop: '20px',
      }}>
        <h3 style={{ marginTop: 0, marginBottom: '20px' }}>关于</h3>
        
        <div style={{ fontSize: '13px', color: '#6b7280' }}>
          <p style={{ margin: '0 0 8px 0' }}>
            <strong>AI 错题智能归纳助手</strong>
          </p>
          <p style={{ margin: '0 0 8px 0' }}>
            版本 0.1.0
          </p>
          <p style={{ margin: 0 }}>
            使用 DeepSeek AI 帮助分析错题、找出薄弱点、定位教材章节
          </p>
        </div>
      </div>
    </div>
  );
}

export default SettingsPage;