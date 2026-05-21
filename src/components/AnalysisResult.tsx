import React from 'react';
import { AnalysisResult as AnalysisResultData } from '../services/aiAnalyzer';

interface AnalysisResultProps {
  result: AnalysisResultData;
}

const AnalysisResult: React.FC<AnalysisResultProps> = ({ result }) => {
  const knowledgePoints = result.knowledgePoints || [];
  const solutionSteps = result.solutionSteps || [];
  const similarQuestions = result.similarQuestions || [];

  return (
    <div style={{
      marginTop: '32px',
      background: 'white',
      padding: '24px',
      borderRadius: '12px',
      boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
    }}>
      <h3 style={{ color: '#2c3e50', marginTop: 0, marginBottom: '20px' }}>
        🤖 AI 分析结果
      </h3>

      {/* 错误类型 */}
      <div style={{ marginBottom: '16px' }}>
        <h4 style={{ color: '#e74c3c', marginBottom: '8px', fontSize: '14px' }}>
          ❌ 错误类型：{result.errorType}
        </h4>
        <p style={{ fontSize: '14px', color: '#555', margin: 0 }}>
          {result.errorDetail}
        </p>
      </div>

      {/* 答案对比 */}
      <div style={{
        marginBottom: '16px',
        background: result.isStudentAnswerCorrect ? '#e8f5e9' : '#fff5f5',
        padding: '12px',
        borderRadius: '8px',
        border: `1px solid ${result.isStudentAnswerCorrect ? '#a5d6a7' : '#ffcdd2'}`
      }}>
        <h4 style={{
          color: result.isStudentAnswerCorrect ? '#2e7d32' : '#c62828',
          marginBottom: '8px',
          fontSize: '14px'
        }}>
          {result.isStudentAnswerCorrect ? '✅ 答案正确' : '✅ 正确答案'}
        </h4>
        <p style={{ fontSize: '14px', color: '#374151', margin: '0 0 6px 0' }}>
          学生答案：{result.studentAnswer || '未识别'}
        </p>
        <p style={{ fontSize: '14px', color: '#374151', margin: '0 0 6px 0', fontWeight: 600 }}>
          正确答案：{result.correctAnswer || '未给出'}
        </p>
        {result.answerComparison && (
          <p style={{ fontSize: '13px', color: '#555', margin: 0 }}>
            {result.answerComparison}
          </p>
        )}
      </div>

      {/* 知识点 */}
      <div style={{ marginBottom: '16px' }}>
        <h4 style={{ color: '#3498db', marginBottom: '8px', fontSize: '14px' }}>
          📚 知识点：
        </h4>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {knowledgePoints.map(kp => (
            <span
              key={kp}
              style={{
                background: '#e3f2fd',
                color: '#1976d2',
                padding: '4px 12px',
                borderRadius: '20px',
                fontSize: '13px'
              }}
            >
              {kp}
            </span>
          ))}
        </div>
      </div>

      {/* 教材定位 */}
      <div style={{ marginBottom: '16px', background: '#fff3e0', padding: '12px', borderRadius: '8px' }}>
        <h4 style={{ color: '#e65100', marginBottom: '6px', fontSize: '14px' }}>
          📍 教材章节：
        </h4>
        <p style={{ fontSize: '13px', color: '#e65100', margin: 0 }}>
          {result.textbookId} / {result.chapterPath} / {result.chapterTitle}
        </p>
      </div>

      {/* 解题步骤 */}
      <div style={{ marginBottom: '16px' }}>
        <h4 style={{ color: '#27ae60', marginBottom: '12px', fontSize: '14px' }}>
          ✨ 解题步骤：
        </h4>
        {solutionSteps.map(step => (
          <div key={step.step} style={{ marginBottom: '8px', paddingLeft: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
              <span style={{
                background: '#3498db',
                color: 'white',
                width: '24px',
                height: '24px',
                borderRadius: '50%',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '12px',
                flexShrink: 0
              }}>
                {step.step}
              </span>
              <span style={{ fontSize: '14px', color: '#555' }}>
                {step.content}
                {step.highlight && (
                  <b style={{ color: '#2c3e50', marginLeft: '4px' }}>
                    [{step.highlight}]
                  </b>
                )}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* 学习建议 */}
      <div style={{ marginBottom: '16px', background: '#e8f5e9', padding: '12px', borderRadius: '8px' }}>
        <h4 style={{ color: '#2e7d32', marginBottom: '6px', fontSize: '14px' }}>
          💡 学习建议：
        </h4>
        <p style={{ fontSize: '13px', color: '#2e7d32', margin: 0 }}>
          {result.tips}
        </p>
      </div>

      {/* 同类题推荐 */}
      <div>
        <h4 style={{ color: '#8e44ad', marginBottom: '12px', fontSize: '14px' }}>
          📝 同类题推荐：
        </h4>
        {similarQuestions.map((q, idx) => (
          <div key={idx} style={{ marginBottom: '12px', background: '#f3e5f5', padding: '12px', borderRadius: '8px' }}>
            <div style={{ fontWeight: 500, color: '#4a148c', marginBottom: '4px', fontSize: '14px' }}>
              {q.question}
            </div>
            <div style={{ fontSize: '12px', color: '#7b1fa2' }}>
              答案：{q.answer}
              <br />
              <span style={{ color: '#9c27b0' }}>提示：{q.hint}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AnalysisResult;
