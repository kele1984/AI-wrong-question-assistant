import { useState, useMemo } from 'react';
import { useAppStore } from '../store';
import { WrongQuestion } from '../types';
import { getStageLabel } from '../utils/ebbinghaus';

const SUBJECTS = [
  { label: '全部学科', value: '' },
  { label: '数学', value: 'math' },
  { label: '语文', value: 'chinese' },
  { label: '英语', value: 'english' },
  { label: '物理', value: 'physics' },
  { label: '化学', value: 'chemistry' },
  { label: '生物', value: 'biology' },
  { label: '政治', value: 'politics' },
  { label: '历史', value: 'history' },
  { label: '地理', value: 'geography' },
];

const DIFFICULTIES = [
  { label: '全部难度', value: '' },
  { label: '简单', value: 'easy' },
  { label: '中等', value: 'medium' },
  { label: '困难', value: 'hard' },
];

const MASTERY_STATUS = [
  { label: '全部状态', value: '' },
  { label: '未复习', value: 'new' },
  { label: '复习中', value: 'reviewing' },
  { label: '已掌握', value: 'mastered' },
];

function QuestionListPage() {
  const { questions, updateQuestion, deleteQuestion } = useAppStore();
  const [editingId, setEditingId] = useState<number | string | null>(null);
  const [editForm, setEditForm] = useState<Partial<WrongQuestion>>({});

  const [filters, setFilters] = useState({
    subject: '',
    difficulty: '',
    errorType: '',
    mastery: '',
    keyword: '',
    chapterPath: '',
  });

  const [showFilters, setShowFilters] = useState(false);
  const [expandedLogs, setExpandedLogs] = useState<number | string | null>(null);

  const getSubjectName = (subject: string) => {
    const subjects: Record<string, string> = {
      math: '数学', chinese: '语文', english: '英语',
      physics: '物理', chemistry: '化学', biology: '生物',
      politics: '政治', history: '历史', geography: '地理',
    };
    return subjects[subject] || subject;
  };

  const getDifficultyColor = (difficulty: string) => {
    const colors: Record<string, string> = {
      easy: '#10b981', medium: '#f59e0b', hard: '#ef4444',
    };
    return colors[difficulty] || '#6b7280';
  };

  const getDifficultyName = (difficulty: string) => {
    const names: Record<string, string> = {
      easy: '简单', medium: '中等', hard: '困难',
    };
    return names[difficulty] || difficulty;
  };

  const filteredQuestions = useMemo(() => {
    return questions.filter(q => {
      if (filters.subject && q.subject !== filters.subject) return false;
      if (filters.difficulty && q.difficulty !== filters.difficulty) return false;
      if (filters.errorType) {
        const normalizedError = (q.errorType || '').toLowerCase().replace(/\s+/g, '_');
        if (!normalizedError.includes(filters.errorType.toLowerCase())) return false;
      }
      if (filters.keyword) {
        const kw = filters.keyword.toLowerCase();
        const matchText = q.questionText.toLowerCase().includes(kw) ||
                        (q.wrongAnswer || '').toLowerCase().includes(kw) ||
                        (q.errorDetail || '').toLowerCase().includes(kw) ||
                        (q.chapterTitle || '').toLowerCase().includes(kw);
        if (!matchText) return false;
      }
      if (filters.chapterPath) {
        const cp = filters.chapterPath.toLowerCase();
        if (!(q.chapterPath || '').toLowerCase().includes(cp) &&
            !(q.chapterTitle || '').toLowerCase().includes(cp)) {
          return false;
        }
      }
      if (filters.mastery) {
        if (filters.mastery === 'new' && (q.reviewCount && q.reviewCount > 0)) return false;
        if (filters.mastery === 'reviewing' && (!q.reviewCount || q.reviewCount === 0 || q.mastered)) return false;
        if (filters.mastery === 'mastered' && !q.mastered) return false;
      }
      return true;
    });
  }, [questions, filters]);

  const startEditing = (q: WrongQuestion) => {
    setEditingId(q.id || null);
    setEditForm({
      errorType: q.errorType || '',
      errorDetail: q.errorDetail || '',
      knowledgePoints: q.knowledgePoints || [],
      difficulty: q.difficulty || 'medium',
      tips: q.tips || '',
      chapterPath: q.chapterPath || '',
      chapterTitle: q.chapterTitle || '',
      textbookId: q.textbookId || '',
    });
  };

  const saveEdit = () => {
    if (editingId === null) return;
    updateQuestion(editingId, editForm);
    setEditingId(null);
    setEditForm({});
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditForm({});
  };

  const clearFilters = () => {
    setFilters({ subject: '', difficulty: '', errorType: '', mastery: '', keyword: '', chapterPath: '' });
  };

  const hasActiveFilters = Object.values(filters).some(v => v !== '');

  return (
    <div className="page-container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <h2 style={{ margin: 0 }}>错题本</h2>
        <button
          onClick={() => setShowFilters(!showFilters)}
          style={{
            padding: '8px 16px',
            background: showFilters ? '#3b82f6' : 'white',
            color: showFilters ? 'white' : '#3b82f6',
            border: '1px solid #3b82f6',
            borderRadius: '8px',
            cursor: 'pointer',
            fontSize: '14px',
          }}
        >
          {showFilters ? '隐藏筛选' : '显示筛选'}
        </button>
      </div>

      {showFilters && (
        <div style={{
          background: 'white',
          borderRadius: '12px',
          padding: '20px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
          marginBottom: '20px',
        }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px', marginBottom: '16px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '4px', fontSize: '13px', color: '#6b7280' }}>学科</label>
              <select
                value={filters.subject}
                onChange={(e) => setFilters({ ...filters, subject: e.target.value })}
                style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #d1d5db' }}
              >
                {SUBJECTS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: '4px', fontSize: '13px', color: '#6b7280' }}>难度</label>
              <select
                value={filters.difficulty}
                onChange={(e) => setFilters({ ...filters, difficulty: e.target.value })}
                style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #d1d5db' }}
              >
                {DIFFICULTIES.map(d => <option key={d.value} value={d.value}>{d.label}</option>)}
              </select>
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: '4px', fontSize: '13px', color: '#6b7280' }}>掌握状态</label>
              <select
                value={filters.mastery}
                onChange={(e) => setFilters({ ...filters, mastery: e.target.value })}
                style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #d1d5db' }}
              >
                {MASTERY_STATUS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
              </select>
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: '4px', fontSize: '13px', color: '#6b7280' }}>章节</label>
              <input
                type="text"
                value={filters.chapterPath}
                onChange={(e) => setFilters({ ...filters, chapterPath: e.target.value })}
                placeholder="搜索章节..."
                style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #d1d5db', boxSizing: 'border-box' }}
              />
            </div>
          </div>

          <div style={{ marginBottom: '12px' }}>
            <label style={{ display: 'block', marginBottom: '4px', fontSize: '13px', color: '#6b7280' }}>关键词搜索</label>
            <input
              type="text"
              value={filters.keyword}
              onChange={(e) => setFilters({ ...filters, keyword: e.target.value })}
              placeholder="搜索题目、错误答案、知识点..."
              style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #d1d5db', boxSizing: 'border-box' }}
            />
          </div>

          <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
            <button onClick={clearFilters} disabled={!hasActiveFilters} style={{
              padding: '8px 16px',
              background: 'white',
              color: '#6b7280',
              border: '1px solid #d1d5db',
              borderRadius: '6px',
              cursor: hasActiveFilters ? 'pointer' : 'not-allowed',
              opacity: hasActiveFilters ? 1 : 0.5,
            }}>
              清除筛选
            </button>
          </div>
        </div>
      )}

      <div style={{ marginBottom: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ color: '#6b7280', fontSize: '14px' }}>
          {hasActiveFilters ? (
            <>显示 <strong style={{ color: '#3b82f6' }}>{filteredQuestions.length}</strong> / {questions.length} 道题</>
          ) : (
            <>共 <strong>{questions.length}</strong> 道题</>
          )}
        </span>
        {hasActiveFilters && (
          <span style={{ fontSize: '13px', color: '#10b981' }}>
            筛选条件已激活
          </span>
        )}
      </div>

      {filteredQuestions.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 20px', color: '#9ca3af' }}>
          <div style={{ fontSize: '64px', marginBottom: '16px' }}>📚</div>
          <h3 style={{ margin: '0 0 8px 0' }}>
            {hasActiveFilters ? '没有符合条件的题目' : '还没有错题'}
          </h3>
          <p>{hasActiveFilters ? '尝试调整筛选条件' : '去「录入错题」添加第一道题吧！'}</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {filteredQuestions.map((q) => {
            const isEditing = editingId === q.id;
            return (
              <div key={q.id} style={{
                background: 'white',
                borderRadius: '12px',
                padding: '20px',
                boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
                border: isEditing ? '2px solid #3b82f6' : '1px solid #e5e7eb',
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                    <span style={{
                      background: '#3b82f6',
                      color: 'white',
                      padding: '4px 12px',
                      borderRadius: '4px',
                      fontSize: '12px',
                      fontWeight: 'bold',
                    }}>
                      {getSubjectName(q.subject)}
                    </span>
                    {isEditing ? (
                      <select
                        value={editForm.difficulty || 'medium'}
                        onChange={(e) => setEditForm({ ...editForm, difficulty: e.target.value })}
                        style={{ padding: '4px 8px', borderRadius: '4px', border: '1px solid #d1d5db', fontSize: '12px' }}
                      >
                        <option value="easy">简单</option>
                        <option value="medium">中等</option>
                        <option value="hard">困难</option>
                      </select>
                    ) : (
                      <span style={{
                        background: getDifficultyColor(q.difficulty || 'medium'),
                        color: 'white',
                        padding: '4px 12px',
                        borderRadius: '4px',
                        fontSize: '12px',
                      }}>
                        {getDifficultyName(q.difficulty || 'medium')}
                      </span>
                    )}
                    {q.chapterTitle && !isEditing && (
                      <span style={{
                        background: '#f3f4f6',
                        color: '#4b5563',
                        padding: '4px 12px',
                        borderRadius: '4px',
                        fontSize: '12px',
                      }}>
                        {q.chapterTitle}
                      </span>
                    )}
                    {q.mastered && (
                      <span style={{ background: '#d1fae5', color: '#065f46', padding: '4px 12px', borderRadius: '4px', fontSize: '12px' }}>
                        ✓ 已掌握
                      </span>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    {isEditing ? (
                      <>
                        <button onClick={saveEdit} style={{
                          background: '#10b981', color: 'white', border: 'none',
                          borderRadius: '6px', padding: '6px 14px', cursor: 'pointer', fontSize: '13px', fontWeight: 'bold',
                        }}>💾 保存</button>
                        <button onClick={cancelEdit} style={{
                          background: '#6b7280', color: 'white', border: 'none',
                          borderRadius: '6px', padding: '6px 14px', cursor: 'pointer', fontSize: '13px',
                        }}>取消</button>
                      </>
                    ) : (
                      <>
                        <button onClick={() => startEditing(q)} style={{
                          background: 'none', border: 'none', color: '#3b82f6',
                          cursor: 'pointer', fontSize: '14px',
                        }} title="编辑">✏️</button>
                        <button onClick={() => deleteQuestion(q.id || 0)} style={{
                          background: 'none', border: 'none', color: '#ef4446',
                          cursor: 'pointer', fontSize: '20px',
                        }} title="删除">🗑️</button>
                      </>
                    )}
                  </div>
                </div>

                <div style={{ marginBottom: '12px' }}>
                  <h4 style={{ margin: '0 0 8px 0', color: '#1f2937' }}>题目</h4>
                  <p style={{ margin: 0, lineHeight: '1.6', color: '#374151', whiteSpace: 'pre-wrap' }}>
                    {q.questionText}
                  </p>
                </div>

                <div style={{ marginBottom: '12px' }}>
                  <h4 style={{ margin: '0 0 8px 0', color: '#1f2937' }}>错误答案</h4>
                  <p style={{ margin: 0, color: '#ef4444', lineHeight: '1.6' }}>
                    {q.wrongAnswer}
                  </p>
                </div>

                {isEditing ? (
                  <div style={{ borderTop: '1px solid #e5e7eb', paddingTop: '16px', marginTop: '16px' }}>
                    <h4 style={{ margin: '0 0 16px 0', color: '#3b82f6' }}>✏️ 编辑分析结果</h4>
                    <div style={{ display: 'grid', gap: '12px' }}>
                      <div>
                        <label style={{ display: 'block', marginBottom: '4px', fontSize: '13px', fontWeight: 'bold', color: '#374151' }}>错误类型</label>
                        <input type="text" value={editForm.errorType || ''} onChange={(e) => setEditForm({ ...editForm, errorType: e.target.value })} style={{ width: '100%', padding: '8px', border: '1px solid #d1d5db', borderRadius: '6px', boxSizing: 'border-box' }} />
                      </div>
                      <div>
                        <label style={{ display: 'block', marginBottom: '4px', fontSize: '13px', fontWeight: 'bold', color: '#374151' }}>错误详情</label>
                        <textarea value={editForm.errorDetail || ''} onChange={(e) => setEditForm({ ...editForm, errorDetail: e.target.value })} rows={2} style={{ width: '100%', padding: '8px', border: '1px solid #d1d5db', borderRadius: '6px', boxSizing: 'border-box' }} />
                      </div>
                      <div>
                        <label style={{ display: 'block', marginBottom: '4px', fontSize: '13px', fontWeight: 'bold', color: '#374151' }}>知识点（用逗号分隔）</label>
                        <input type="text" value={(editForm.knowledgePoints || []).join(', ')} onChange={(e) => setEditForm({ ...editForm, knowledgePoints: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })} style={{ width: '100%', padding: '8px', border: '1px solid #d1d5db', borderRadius: '6px', boxSizing: 'border-box' }} />
                      </div>
                      <div>
                        <label style={{ display: 'block', marginBottom: '4px', fontSize: '13px', fontWeight: 'bold', color: '#374151' }}>学习建议</label>
                        <textarea value={editForm.tips || ''} onChange={(e) => setEditForm({ ...editForm, tips: e.target.value })} rows={2} style={{ width: '100%', padding: '8px', border: '1px solid #d1d5db', borderRadius: '6px', boxSizing: 'border-box' }} />
                      </div>
                      <div>
                        <label style={{ display: 'block', marginBottom: '4px', fontSize: '13px', fontWeight: 'bold', color: '#374151' }}>教材章节路径</label>
                        <input type="text" value={editForm.chapterPath || ''} onChange={(e) => setEditForm({ ...editForm, chapterPath: e.target.value })} style={{ width: '100%', padding: '8px', border: '1px solid #d1d5db', borderRadius: '6px', boxSizing: 'border-box' }} />
                      </div>
                      <div>
                        <label style={{ display: 'block', marginBottom: '4px', fontSize: '13px', fontWeight: 'bold', color: '#374151' }}>章节标题</label>
                        <input type="text" value={editForm.chapterTitle || ''} onChange={(e) => setEditForm({ ...editForm, chapterTitle: e.target.value })} style={{ width: '100%', padding: '8px', border: '1px solid #d1d5db', borderRadius: '6px', boxSizing: 'border-box' }} />
                      </div>
                      <div>
                        <label style={{ display: 'block', marginBottom: '8px', fontSize: '13px', fontWeight: 'bold', color: '#374151' }}>解题步骤</label>
                        {(editForm.solutionSteps || []).map((step, i) => (
                          <div key={i} style={{ display: 'flex', gap: '8px', marginBottom: '8px', alignItems: 'flex-start' }}>
                            <span style={{ background: '#3b82f6', color: 'white', width: '24px', height: '24px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', flexShrink: 0 }}>{step.step}</span>
                            <input type="text" value={step.content} onChange={(e) => {
                              const newSteps = [...(editForm.solutionSteps || [])];
                              newSteps[i] = { ...newSteps[i], content: e.target.value };
                              setEditForm({ ...editForm, solutionSteps: newSteps });
                            }} placeholder={`步骤 ${i + 1} 内容`} style={{ flex: 1, padding: '6px', border: '1px solid #d1d5db', borderRadius: '4px', fontSize: '12px' }} />
                            <input type="text" value={step.highlight} onChange={(e) => {
                              const newSteps = [...(editForm.solutionSteps || [])];
                              newSteps[i] = { ...newSteps[i], highlight: e.target.value };
                              setEditForm({ ...editForm, solutionSteps: newSteps });
                            }} placeholder="关键点（可选）" style={{ width: '120px', padding: '6px', border: '1px solid #d1d5db', borderRadius: '4px', fontSize: '12px' }} />
                            <button onClick={() => {
                              const newSteps = (editForm.solutionSteps || []).filter((_, idx) => idx !== i).map((s, idx) => ({ ...s, step: idx + 1 }));
                              setEditForm({ ...editForm, solutionSteps: newSteps });
                            }} style={{ background: '#fee2e2', border: 'none', borderRadius: '4px', padding: '6px 8px', cursor: 'pointer', color: '#dc2626' }}>✕</button>
                          </div>
                        ))}
                        <button onClick={() => {
                          const newSteps = [...(editForm.solutionSteps || []), { step: (editForm.solutionSteps?.length || 0) + 1, content: '', highlight: '' }];
                          setEditForm({ ...editForm, solutionSteps: newSteps });
                        }} style={{ padding: '6px 12px', background: '#f3f4f6', border: '1px dashed #d1d5db', borderRadius: '4px', cursor: 'pointer', fontSize: '12px', color: '#6b7280' }}>+ 添加步骤</button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <>
                    {q.knowledgePoints && q.knowledgePoints.length > 0 && (
                      <div style={{ marginBottom: '12px' }}>
                        <h4 style={{ margin: '0 0 8px 0', color: '#1f2937' }}>知识点</h4>
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                          {q.knowledgePoints.map((point, i) => (
                            <span key={i} style={{ background: '#dbeafe', color: '#1e40af', padding: '4px 10px', borderRadius: '12px', fontSize: '12px' }}>
                              {point}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    {q.errorType && (
                      <div style={{ background: '#fef3c7', borderLeft: '4px solid #f59e0b', padding: '12px 16px', borderRadius: '0 4px 4px 0', marginBottom: '12px' }}>
                        <strong style={{ color: '#d97706' }}>错因：</strong>
                        <span style={{ color: '#92400e' }}>{q.errorType} - {q.errorDetail}</span>
                      </div>
                    )}
                    {q.solutionSteps && q.solutionSteps.length > 0 && (
                      <div style={{ marginBottom: '12px' }}>
                        <h4 style={{ margin: '0 0 8px 0', color: '#1f2937' }}>解题步骤</h4>
                        {q.solutionSteps.map((step, i) => (
                          <div key={i} style={{ display: 'flex', gap: '12px', marginBottom: '6px', alignItems: 'flex-start' }}>
                            <span style={{ background: '#3b82f6', color: 'white', width: '24px', height: '24px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', flexShrink: 0 }}>{step.step}</span>
                            <span style={{ fontSize: '14px', color: '#374151' }}>{step.content}{step.highlight && <b style={{ color: '#3b82f6' }}> [{step.highlight}]</b>}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {q.reviewCount && q.reviewCount > 0 && (
                      <div style={{ marginBottom: '12px' }}>
                        <div
                          onClick={() => setExpandedLogs(expandedLogs === q.id ? null : (q.id || null))}
                          style={{
                            background: '#f9fafb',
                            padding: '12px',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                          }}
                        >
                          <div>
                            <strong style={{ color: '#374151', fontSize: '13px' }}>📊 复习记录</strong>
                            <span style={{ marginLeft: '8px', fontSize: '12px', color: '#6b7280' }}>
                              已复习 {q.reviewCount} 次 | {getStageLabel(q.reviewStage || 0)}
                              {q.mastered && <span style={{ color: '#10b981', marginLeft: '8px' }}>✓ 已掌握</span>}
                            </span>
                          </div>
                          <span style={{ color: '#6b7280', fontSize: '12px' }}>{expandedLogs === q.id ? '▲' : '▼'}</span>
                        </div>

                        {expandedLogs === q.id && q.reviewLogs && (
                          <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                            {q.reviewLogs.slice().reverse().map((log, i) => (
                              <div key={log.id || i} style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                padding: '8px 12px',
                                background: 'white',
                                borderRadius: '6px',
                                border: '1px solid #e5e7eb',
                                fontSize: '12px',
                              }}>
                                <span style={{ color: '#374151' }}>
                                  {new Date(log.reviewDate).toLocaleDateString('zh-CN')} {new Date(log.reviewDate).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}
                                </span>
                                <span style={{
                                  padding: '2px 8px',
                                  borderRadius: '12px',
                                  fontSize: '11px',
                                  fontWeight: 'bold',
                                  background: log.result === 'correct' ? '#d1fae5' : log.result === 'forgot' ? '#fef3c7' : '#fee2e2',
                                  color: log.result === 'correct' ? '#065f46' : log.result === 'forgot' ? '#92400e' : '#991b1b',
                                }}>
                                  {log.result === 'correct' ? '✅ 做对了' : log.result === 'forgot' ? '🤔 有点模糊' : '❌ 又错了'}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                    {q.tips && (
                      <div style={{ background: '#f0fdf4', borderLeft: '4px solid #22c55e', padding: '12px 16px', borderRadius: '0 4px 4px 0' }}>
                        <strong style={{ color: '#166534' }}>💡 建议：</strong>
                        <span style={{ color: '#166534' }}>{q.tips}</span>
                      </div>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default QuestionListPage;