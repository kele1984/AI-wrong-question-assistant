import { useAppStore } from '../store';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16', '#f97316'];

function ReportPage() {
  const { questions, getWeaknesses } = useAppStore();
  const weaknesses = getWeaknesses();

  const getSubjectName = (subject: string) => {
    const subjects: Record<string, string> = {
      math: '数学', chinese: '语文', english: '英语',
      physics: '物理', chemistry: '化学', biology: '生物',
      politics: '政治', history: '历史', geography: '地理',
    };
    return subjects[subject] || subject;
  };

  const getSubjectStats = () => {
    const stats: Record<string, number> = {};
    questions.forEach(q => {
      stats[q.subject] = (stats[q.subject] || 0) + 1;
    });
    return Object.entries(stats).sort((a, b) => b[1] - a[1]);
  };

  const getDifficultyStats = () => {
    const stats = { easy: 0, medium: 0, hard: 0 };
    questions.forEach(q => {
      const d = q.difficulty || 'medium';
      if (d in stats) stats[d as keyof typeof stats]++;
    });
    return stats;
  };

  const getMasteredStats = () => {
    const mastered = questions.filter(q => q.mastered).length;
    const reviewing = questions.filter(q => !q.mastered && q.reviewCount && q.reviewCount > 0).length;
    const newQuestions = questions.filter(q => !q.reviewCount || q.reviewCount === 0).length;
    return { mastered, reviewing, newQuestions };
  };

  const subjectStats = getSubjectStats();
  const difficultyStats = getDifficultyStats();
  const masteredStats = getMasteredStats();
  const maxCount = Math.max(...subjectStats.map(([_, c]) => c), 1);

  const totalWeaknessCount = weaknesses.reduce((sum, w) => sum + w.count, 0);

  return (
    <div className="page-container">
      <h2>学情报告</h2>

      {/* 概览卡片 */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
        gap: '16px',
        marginBottom: '24px',
      }}>
        <div style={{
          background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
          borderRadius: '16px',
          padding: '20px',
          color: 'white',
        }}>
          <div style={{ fontSize: '14px', opacity: 0.9 }}>总错题数</div>
          <div style={{ fontSize: '36px', fontWeight: 'bold' }}>{questions.length}</div>
        </div>

        <div style={{
          background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
          borderRadius: '16px',
          padding: '20px',
          color: 'white',
        }}>
          <div style={{ fontSize: '14px', opacity: 0.9 }}>已掌握</div>
          <div style={{ fontSize: '36px', fontWeight: 'bold' }}>{masteredStats.mastered}</div>
        </div>

        <div style={{
          background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
          borderRadius: '16px',
          padding: '20px',
          color: 'white',
        }}>
          <div style={{ fontSize: '14px', opacity: 0.9 }}>薄弱知识点</div>
          <div style={{ fontSize: '36px', fontWeight: 'bold' }}>{weaknesses.length}</div>
        </div>

        <div style={{
          background: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)',
          borderRadius: '16px',
          padding: '20px',
          color: 'white',
        }}>
          <div style={{ fontSize: '14px', opacity: 0.9 }}>覆盖学科</div>
          <div style={{ fontSize: '36px', fontWeight: 'bold' }}>{subjectStats.length}</div>
        </div>
      </div>

      {questions.length === 0 ? (
        <div style={{
          background: 'white',
          borderRadius: '16px',
          padding: '60px 20px',
          textAlign: 'center',
          color: '#9ca3af',
          boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
        }}>
          <div style={{ fontSize: '64px', marginBottom: '16px' }}>📊</div>
          <h3 style={{ margin: '0 0 8px 0', color: '#374151' }}>还没有数据</h3>
          <p>多录入一些错题后，这里会生成详细的学情分析报告！</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '20px' }}>
          {/* 学科分布柱状图 */}
          <div style={{
            background: 'white',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
          }}>
            <h3 style={{ margin: '0 0 8px 0', fontSize: '16px', color: '#1f2937' }}>📚 学科分布</h3>
            <p style={{ margin: '0 0 20px 0', fontSize: '13px', color: '#6b7280' }}>
              各学科错题数量对比
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {subjectStats.map(([subject, count], i) => (
                <div key={subject}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                    <span style={{ fontSize: '13px', color: '#374151' }}>
                      <span style={{
                        display: 'inline-block',
                        width: '12px',
                        height: '12px',
                        borderRadius: '3px',
                        background: COLORS[i % COLORS.length],
                        marginRight: '8px',
                        verticalAlign: 'middle',
                      }} />
                      {getSubjectName(subject)}
                    </span>
                    <span style={{ fontSize: '13px', fontWeight: '600', color: '#374151' }}>{count}</span>
                  </div>
                  <div style={{ background: '#f3f4f6', borderRadius: '4px', height: '8px', overflow: 'hidden' }}>
                    <div style={{
                      width: `${(count / maxCount) * 100}%`,
                      height: '100%',
                      background: COLORS[i % COLORS.length],
                      borderRadius: '4px',
                      transition: 'width 0.5s ease',
                    }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 难度分布 */}
          <div style={{
            background: 'white',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
          }}>
            <h3 style={{ margin: '0 0 8px 0', fontSize: '16px', color: '#1f2937' }}>📈 难度分布</h3>
            <p style={{ margin: '0 0 20px 0', fontSize: '13px', color: '#6b7280' }}>
              各难度级别错题占比
            </p>
            <div style={{ display: 'flex', justifyContent: 'space-around', alignItems: 'flex-end', height: '160px' }}>
              {[
                { label: '简单', count: difficultyStats.easy, color: '#10b981' },
                { label: '中等', count: difficultyStats.medium, color: '#f59e0b' },
                { label: '困难', count: difficultyStats.hard, color: '#ef4444' },
              ].map(({ label, count, color }) => {
                const height = questions.length > 0 ? (count / questions.length) * 100 : 0;
                return (
                  <div key={label} style={{ textAlign: 'center', flex: 1 }}>
                    <div style={{ fontSize: '20px', fontWeight: 'bold', color, marginBottom: '8px' }}>{count}</div>
                    <div style={{
                      background: '#f3f4f6',
                      borderRadius: '6px',
                      width: '60px',
                      height: '100px',
                      display: 'flex',
                      alignItems: 'flex-end',
                      margin: '0 auto',
                      overflow: 'hidden',
                    }}>
                      <div style={{
                        width: '100%',
                        height: `${height}%`,
                        background: color,
                        borderRadius: '6px',
                        transition: 'height 0.5s ease',
                        minHeight: count > 0 ? '4px' : '0',
                      }} />
                    </div>
                    <div style={{ fontSize: '13px', color: '#6b7280', marginTop: '8px' }}>{label}</div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 掌握进度 */}
          <div style={{
            background: 'white',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
          }}>
            <h3 style={{ margin: '0 0 8px 0', fontSize: '16px', color: '#1f2937' }}>🎯 掌握进度</h3>
            <p style={{ margin: '0 0 20px 0', fontSize: '13px', color: '#6b7280' }}>
              错题掌握情况
            </p>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
              {[
                { label: '已掌握', count: masteredStats.mastered, color: '#10b981' },
                { label: '复习中', count: masteredStats.reviewing, color: '#f59e0b' },
                { label: '新题目', count: masteredStats.newQuestions, color: '#6b7280' },
              ].map(({ label, count, color }) => (
                <div key={label} style={{ textAlign: 'center', flex: 1 }}>
                  <div style={{
                    width: '64px',
                    height: '64px',
                    borderRadius: '50%',
                    background: `${color}20`,
                    border: `3px solid ${color}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 8px',
                  }}>
                    <span style={{ fontSize: '20px', fontWeight: 'bold', color }}>{count}</span>
                  </div>
                  <span style={{ fontSize: '13px', color: '#6b7280' }}>{label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* 薄弱点TOP5 */}
          <div style={{
            background: 'white',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
          }}>
            <h3 style={{ margin: '0 0 8px 0', fontSize: '16px', color: '#1f2937' }}>⚠️ TOP5 薄弱知识点</h3>
            <p style={{ margin: '0 0 20px 0', fontSize: '13px', color: '#6b7280' }}>
              需要重点复习的知识点
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {weaknesses.slice(0, 5).map((w, i) => (
                <div key={w.point} style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span style={{
                    width: '24px',
                    height: '24px',
                    borderRadius: '50%',
                    background: i === 0 ? '#ef4444' : i === 1 ? '#f59e0b' : '#3b82f6',
                    color: 'white',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '12px',
                    fontWeight: 'bold',
                    flexShrink: 0,
                  }}>
                    {i + 1}
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{
                      fontSize: '13px',
                      color: '#374151',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}>
                      {w.point}
                    </div>
                    <div style={{ background: '#f3f4f6', borderRadius: '4px', height: '4px', marginTop: '4px' }}>
                      <div style={{
                        width: `${(w.count / totalWeaknessCount) * 100}%`,
                        height: '100%',
                        background: i === 0 ? '#ef4444' : i === 1 ? '#f59e0b' : '#3b82f6',
                        borderRadius: '4px',
                      }} />
                    </div>
                  </div>
                  <span style={{ fontSize: '13px', color: '#6b7280', flexShrink: 0 }}>
                    {w.count}题
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 薄弱点详细列表 */}
      {weaknesses.length > 0 && (
        <div style={{
          background: 'white',
          borderRadius: '16px',
          padding: '24px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
          marginTop: '20px',
        }}>
          <h3 style={{ margin: '0 0 8px 0', fontSize: '16px', color: '#1f2937' }}>📋 知识薄弱点详情</h3>
          <p style={{ margin: '0 0 20px 0', fontSize: '13px', color: '#6b7280' }}>
            根据错题频率排序，点击可查看相关题目
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {weaknesses.map((w, index) => (
              <details key={w.point} style={{
                border: '1px solid #e5e7eb',
                borderRadius: '12px',
                padding: '16px',
                transition: 'all 0.2s',
              }}>
                <summary style={{
                  cursor: 'pointer',
                  fontWeight: '600',
                  color: '#374151',
                  listStyle: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                }}>
                  <span style={{
                    width: '24px',
                    height: '24px',
                    borderRadius: '50%',
                    background: index < 3 ? '#fef2f2' : '#f3f4f6',
                    color: index < 3 ? '#dc2626' : '#6b7280',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '12px',
                    flexShrink: 0,
                  }}>
                    {index + 1}
                  </span>
                  <span style={{ flex: 1 }}>{w.point}</span>
                  <span style={{
                    background: index < 3 ? '#fef2f2' : '#f3f4f6',
                    color: index < 3 ? '#dc2626' : '#6b7280',
                    padding: '4px 12px',
                    borderRadius: '20px',
                    fontSize: '13px',
                  }}>
                    {w.count} 道题
                  </span>
                  {w.questions[0]?.chapterTitle && (
                    <span style={{ color: '#6b7280', fontSize: '13px' }}>
                      📖 {w.questions[0].chapterTitle}
                    </span>
                  )}
                </summary>
                <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px solid #e5e7eb' }}>
                  {w.questions.map((q, i) => (
                    <div key={i} style={{
                      padding: '8px 12px',
                      background: '#f9fafb',
                      borderRadius: '8px',
                      marginTop: i > 0 ? '8px' : 0,
                      fontSize: '13px',
                      color: '#4b5563',
                    }}>
                      <strong>{getSubjectName(q.subject)}:</strong> {q.questionText.substring(0, 80)}
                      {q.questionText.length > 80 && '...'}
                    </div>
                  ))}
                </div>
              </details>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default ReportPage;