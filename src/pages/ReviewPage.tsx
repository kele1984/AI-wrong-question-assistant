import { useAppStore } from '../store';
import { getStageLabel } from '../utils/ebbinghaus';
import { useState } from 'react';

function ReviewPage() {
  const { getTodayReviews, submitReview, questions } = useAppStore();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const todayReviews = getTodayReviews();
  const current = todayReviews[currentIndex];

  const handleReview = (result: 'correct' | 'wrong' | 'forgot') => {
    if (!current || !current.id) return;
    submitReview(current.id, result);
    setSubmitted(true);
    setTimeout(() => {
      if (currentIndex < todayReviews.length - 1) {
        setCurrentIndex(currentIndex + 1);
      }
      setShowAnswer(false);
      setSubmitted(false);
    }, 800);
  };

  const getSubjectName = (subject: string) => {
    const subjects: Record<string, string> = {
      math: '数学', chinese: '语文', english: '英语',
      physics: '物理', chemistry: '化学', biology: '生物',
      politics: '政治', history: '历史', geography: '地理',
    };
    return subjects[subject] || subject;
  };

  const totalToReview = todayReviews.length;
  const masteredCount = questions.filter((q) => q.mastered).length;
  const totalCount = questions.length;

  return (
    <div className="page-container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h2 style={{ margin: 0 }}>复习</h2>
        <div style={{ display: 'flex', gap: '16px', fontSize: '13px', color: '#6b7280' }}>
          <span>今日复习: <strong style={{ color: '#3b82f6' }}>{totalToReview}</strong> 题</span>
          <span>已掌握: <strong style={{ color: '#10b981' }}>{masteredCount}</strong> / {totalCount}</span>
        </div>
      </div>

      {totalToReview === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 20px' }}>
          {questions.length === 0 ? (
            <>
              <div style={{ fontSize: '64px', marginBottom: '16px' }}>📚</div>
              <h3 style={{ margin: '0 0 8px 0', color: '#374151' }}>还没有错题</h3>
              <p style={{ color: '#9ca3af' }}>先去「录入错题」添加题目吧</p>
            </>
          ) : (
            <>
              <div style={{ fontSize: '64px', marginBottom: '16px' }}>🎉</div>
              <h3 style={{ margin: '0 0 8px 0', color: '#374151' }}>今日复习已完成！</h3>
              <p style={{ color: '#9ca3af' }}>太棒了，今天没有需要复习的题目</p>
            </>
          )}
        </div>
      ) : (
        <div>
          {/* 进度条 */}
          <div style={{
            background: '#e5e7eb',
            borderRadius: '8px',
            height: '8px',
            marginBottom: '20px',
            overflow: 'hidden',
          }}>
            <div style={{
              width: `${((currentIndex + (submitted ? 1 : 0)) / totalToReview) * 100}%`,
              background: '#3b82f6',
              height: '100%',
              borderRadius: '8px',
              transition: 'width 0.3s',
            }} />
          </div>

          <div style={{ textAlign: 'center', marginBottom: '16px', fontSize: '13px', color: '#6b7280' }}>
            第 {currentIndex + 1} / {totalToReview} 题
          </div>

          {/* 题目卡片 */}
          <div style={{
            background: 'white',
            borderRadius: '16px',
            padding: '28px',
            boxShadow: '0 4px 16px rgba(0,0,0,0.1)',
            maxWidth: '600px',
            margin: '0 auto',
          }}>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '16px' }}>
              <span style={{
                background: '#3b82f6',
                color: 'white',
                padding: '4px 12px',
                borderRadius: '4px',
                fontSize: '12px',
                fontWeight: 'bold',
              }}>
                {getSubjectName(current.subject)}
              </span>
              <span style={{
                background: '#f3f4f6',
                color: '#4b5563',
                padding: '4px 12px',
                borderRadius: '4px',
                fontSize: '12px',
              }}>
                {getStageLabel(current.reviewStage || 0)}复习
              </span>
              {current.chapterTitle && (
                <span style={{
                  background: '#fff7ed',
                  color: '#c2410c',
                  padding: '4px 12px',
                  borderRadius: '4px',
                  fontSize: '12px',
                }}>
                  {current.chapterTitle}
                </span>
              )}
            </div>

            <div style={{ marginBottom: '20px' }}>
              <h4 style={{ margin: '0 0 8px 0', color: '#1f2937', fontSize: '14px' }}>题目</h4>
              <p style={{
                margin: 0,
                lineHeight: '1.8',
                color: '#374151',
                fontSize: '15px',
                whiteSpace: 'pre-wrap',
              }}>
                {current.questionText}
              </p>
            </div>

            {showAnswer && (
              <div style={{
                borderTop: '2px dashed #e5e7eb',
                paddingTop: '20px',
              }}>
                <div style={{ marginBottom: '16px' }}>
                  <h4 style={{ margin: '0 0 8px 0', color: '#dc2626', fontSize: '14px' }}>你的错误答案</h4>
                  <p style={{
                    margin: 0,
                    color: '#dc2626',
                    background: '#fef2f2',
                    padding: '12px',
                    borderRadius: '8px',
                    lineHeight: '1.6',
                    fontSize: '14px',
                    whiteSpace: 'pre-wrap',
                  }}>
                    {current.wrongAnswer}
                  </p>
                </div>

                {current.errorType && (
                  <div style={{
                    background: '#fef3c7',
                    padding: '12px',
                    borderRadius: '8px',
                    marginBottom: '16px',
                    borderLeft: '4px solid #f59e0b',
                  }}>
                    <strong style={{ color: '#d97706', fontSize: '13px' }}>错因分析：</strong>
                    <span style={{ color: '#92400e', fontSize: '13px' }}>
                      {current.errorType} - {current.errorDetail}
                    </span>
                  </div>
                )}

                {current.tips && (
                  <div style={{
                    background: '#f0fdf4',
                    padding: '12px',
                    borderRadius: '8px',
                    marginBottom: '16px',
                  }}>
                    <strong style={{ color: '#166534', fontSize: '13px' }}>学习建议：</strong>
                    <span style={{ color: '#166534', fontSize: '13px' }}>{current.tips}</span>
                  </div>
                )}

                {/* 复习结果按钮 */}
                {!submitted && (
                  <div>
                    <p style={{ textAlign: 'center', marginBottom: '12px', fontSize: '14px', color: '#374151', fontWeight: 'bold' }}>
                      这次做题结果如何？
                    </p>
                    <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
                      <button onClick={() => handleReview('correct')} style={{
                        flex: 1,
                        padding: '14px 8px',
                        background: '#d1fae5',
                        color: '#065f46',
                        border: '2px solid #6ee7b7',
                        borderRadius: '10px',
                        cursor: 'pointer',
                        fontSize: '15px',
                        fontWeight: 'bold',
                        transition: 'all 0.2s',
                      }}>
                        ✅ 做对了
                      </button>
                      <button onClick={() => handleReview('forgot')} style={{
                        flex: 1,
                        padding: '14px 8px',
                        background: '#fef3c7',
                        color: '#92400e',
                        border: '2px solid #fcd34d',
                        borderRadius: '10px',
                        cursor: 'pointer',
                        fontSize: '15px',
                        fontWeight: 'bold',
                      }}>
                        🤔 有点模糊
                      </button>
                      <button onClick={() => handleReview('wrong')} style={{
                        flex: 1,
                        padding: '14px 8px',
                        background: '#fee2e2',
                        color: '#991b1b',
                        border: '2px solid #fca5a5',
                        borderRadius: '10px',
                        cursor: 'pointer',
                        fontSize: '15px',
                        fontWeight: 'bold',
                      }}>
                        ❌ 又错了
                      </button>
                    </div>
                  </div>
                )}

                {submitted && (
                  <div style={{ textAlign: 'center', padding: '12px', color: '#10b981', fontWeight: 'bold', fontSize: '16px' }}>
                    已记录结果！
                  </div>
                )}
              </div>
            )}

            {!showAnswer && (
              <button
                onClick={() => setShowAnswer(true)}
                style={{
                  width: '100%',
                  padding: '14px',
                  background: '#3b82f6',
                  color: 'white',
                  border: 'none',
                  borderRadius: '10px',
                  fontSize: '16px',
                  fontWeight: 'bold',
                  cursor: 'pointer',
                }}
              >
                查看答案与分析
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default ReviewPage;