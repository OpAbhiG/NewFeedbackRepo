// #hello how are you 
import React, { useState, useMemo, useEffect } from 'react';
import { Line, Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  ArcElement,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  ArcElement,
  Tooltip,
  Legend,
  Filler
);

const EMOJI_SCALE = [
  { value: 1, text: 'Terrible', emoji: '😠' },
  { value: 2, text: 'Poor', emoji: '😕' },
  { value: 3, text: 'Average', emoji: '😐' },
  { value: 4, text: 'Good', emoji: '😊' },
  { value: 5, text: 'Excellent', emoji: '🤩' }
];

export default function Admin({
  feedbacks = [],
  hospitalConfig = {},
  updateConfig,
  deleteFeedback,
  seedDemoData
}) {
  const [sortMode, setSortMode] = useState('newest');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [exportDept, setExportDept] = useState('ALL');

  const [uncheckedDepts, setUncheckedDepts] = useState([]);
  const [uncheckedSentiments, setUncheckedSentiments] = useState([]);

  const [filterDropdownOpen, setFilterDropdownOpen] = useState(false);

  const [adminFeedbacks, setAdminFeedbacks] = useState([]);
  const [departments, setDepartments] = useState([]);
  // const loadDepartments = async () => {
  //   try {
  //     const response = await fetch(
  //       'http://localhost:5000/api/admin/departments'
  //     );

  //     const result = await response.json();

  //     if (response.ok && result.success) {
  //       setDepartments(result.data);
  //     } else {
  //       console.error(
  //         'Failed to load departments:',
  //         result.message
  //       );
  //     }

  //   } catch (error) {
  //     console.error(
  //       'Load departments error:',
  //       error
  //     );
  //   }
  // };
  const [dashboardData, setDashboardData] = useState({
    totalSubmissions: 0,
    activeDepartments: 0,
    positiveResponses: 0,
    averageRating: '0.0',
    nps: {
      totalResponses: 0,
      promoters: {
        count: 0,
        percentage: 0
      },
      passives: {
        count: 0,
        percentage: 0
      },
      detractors: {
        count: 0,
        percentage: 0
      },
      score: 0
    }
  });

  // =========================================================
  // MODAL STATES
  // =========================================================

  const [modalState, setModalState] = useState(null);

  const [selectedSubmission, setSelectedSubmission] = useState(null);

  const [newDept, setNewDept] = useState({
    name: '',
    desc: ''
  });

  const [newQuestion, setNewQuestion] = useState({
    dept: '',
    text: '',
    type: 'emoji-5'
  });

  const [editingQuestion, setEditingQuestion] =
    useState({

      dept: '',

      departmentId: null,

      questionId: null,

      index: null,

      text: '',

      type: 'emoji-5'

    });
  const [confirmAction, setConfirmAction] = useState({
    msg: '',
    onConfirm: null
  });

  // =========================================================
  // FETCH DASHBOARD DATA
  // =========================================================

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const response = await fetch(
          `${process.env.REACT_APP_API_URL}/api/admin/dashboard`
        );

        const result = await response.json();

        if (result.success) {
          setDashboardData(result.data);
        }
      } catch (error) {
        console.error('Dashboard API error:', error);
      }
    };

    fetchDashboardData();
  }, []);

  // =========================================================
  // FETCH FEEDBACKS
  // =========================================================

  useEffect(() => {
    const fetchFeedbacks = async () => {
      try {
        const response = await fetch(
          `${process.env.REACT_APP_API_URL}/api/admin/feedbacks`
        );

        const result = await response.json();

        if (result.success) {
          setAdminFeedbacks(result.data);
        }
      } catch (error) {
        console.error('Feedbacks API error:', error);
      }
    };

    fetchFeedbacks();
  }, []);

  // =========================================================
  // FETCH DEPARTMENTS
  // =========================================================

  const fetchDepartments = async () => {
    try {
      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/api/admin/departments/full`
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        console.error(
          result.message || 'Failed to fetch departments'
        );
        return;
      }

      const config = result.data || {};

      const departmentList = Object.entries(config).map(
        ([name, data]) => ({
          id: data.id || name,
          name,
          icon: data.icon || 'bi-building-fill',
          description: data.description || '',
          questions: data.questions || []
        })
      );

      setDepartments(departmentList);

      if (updateConfig) {
        updateConfig(config);
      }

    } catch (error) {
      console.error(
        'Departments API error:',
        error
      );
    }
  };

  // =========================================================
  // LOAD DEPARTMENTS WHEN ADMIN PAGE OPENS
  // =========================================================

  useEffect(() => {
    fetchDepartments();

    // fetchDepartments is intentionally called once
    // when Admin page loads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // =========================================================
  // FILTERED FEEDBACKS
  // =========================================================

  const dateFilteredFeedbacks = useMemo(() => {
    let result = [...adminFeedbacks];

    // Date From
    if (fromDate) {
      const start = new Date(fromDate);

      start.setHours(0, 0, 0, 0);

      result = result.filter(
        f =>
          f.createdAt &&
          new Date(f.createdAt) >= start
      );
    }

    // Date To
    if (toDate) {
      const end = new Date(toDate);

      end.setHours(23, 59, 59, 999);

      result = result.filter(
        f =>
          f.createdAt &&
          new Date(f.createdAt) <= end
      );
    }

    // Departments
    if (uncheckedDepts.length > 0) {
      result = result.filter(
        f =>
          f.feedbackType &&
          !uncheckedDepts.includes(f.feedbackType)
      );
    }

    // Sentiments
    if (uncheckedSentiments.length > 0) {
      result = result.filter(
        f =>
          f.category &&
          !uncheckedSentiments.includes(f.category)
      );
    }

    return result;
  }, [
    adminFeedbacks,
    fromDate,
    toDate,
    uncheckedDepts,
    uncheckedSentiments
  ]);

  // =========================================================
  // CHART DATA
  // =========================================================

  const chartData = useMemo(() => {
    const monthNames = [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec'
    ];

    const trendLabels = [];
    const trendData = [];

    const today = new Date();

    // Past 6 months
    for (let i = 5; i >= 0; i--) {
      const d = new Date(
        today.getFullYear(),
        today.getMonth() - i,
        1
      );

      trendLabels.push(
        monthNames[d.getMonth()]
      );

      const count =
        dateFilteredFeedbacks.filter(f => {
          const date = new Date(f.createdAt);

          return (
            date.getMonth() === d.getMonth() &&
            date.getFullYear() === d.getFullYear()
          );
        }).length;

      trendData.push(count);
    }

    // Sentiment
    const posCount =
      dateFilteredFeedbacks.filter(
        f => f.category === 'Positive'
      ).length;

    const neuCount =
      dateFilteredFeedbacks.filter(
        f => f.category === 'Neutral'
      ).length;

    const negCount =
      dateFilteredFeedbacks.filter(
        f => f.category === 'Negative'
      ).length;

    const hasData =
      dateFilteredFeedbacks.length > 0;

    // =====================================================
    // NPS
    // =====================================================

    const npsResponses =
      dateFilteredFeedbacks.filter(f => {
        const score = Number(
          f.recommendScore
        );

        return (
          Number.isFinite(score) &&
          score >= 0 &&
          score <= 10
        );
      });

    const totalNpsResponses =
      npsResponses.length;

    const promoterCount =
      npsResponses.filter(f => {
        const score = Number(
          f.recommendScore
        );

        return (
          score >= 9 &&
          score <= 10
        );
      }).length;

    const passiveCount =
      npsResponses.filter(f => {
        const score = Number(
          f.recommendScore
        );

        return (
          score >= 7 &&
          score <= 8
        );
      }).length;

    const detractorCount =
      npsResponses.filter(f => {
        const score = Number(
          f.recommendScore
        );

        return (
          score >= 0 &&
          score <= 6
        );
      }).length;

    const promotersPct =
      totalNpsResponses > 0
        ? Number(
          (
            (promoterCount /
              totalNpsResponses) *
            100
          ).toFixed(1)
        )
        : 0;

    const passivesPct =
      totalNpsResponses > 0
        ? Number(
          (
            (passiveCount /
              totalNpsResponses) *
            100
          ).toFixed(1)
        )
        : 0;

    const detractorsPct =
      totalNpsResponses > 0
        ? Number(
          (
            (detractorCount /
              totalNpsResponses) *
            100
          ).toFixed(1)
        )
        : 0;

    const npsScore =
      totalNpsResponses > 0
        ? Math.round(
          promotersPct -
          detractorsPct
        )
        : 'N/A';

    // =====================================================
    // RETURN CHART DATA
    // =====================================================

    return {
      lineData: {
        labels: trendLabels,

        datasets: [
          {
            label: 'Feedback Entries',
            data: trendData,
            borderColor: '#0f4c81',
            backgroundColor:
              'rgba(15, 76, 129, 0.12)',
            tension: 0.4,
            borderWidth: 3,
            fill: true,
            pointBackgroundColor:
              '#ffffff',
            pointBorderColor:
              '#0f4c81',
            pointBorderWidth: 2,
            pointRadius: 4
          }
        ]
      },

      pieData: {
        labels: hasData
          ? [
            'Positive',
            'Neutral',
            'Negative'
          ]
          : ['No Data'],

        datasets: [
          {
            data: hasData
              ? [
                posCount,
                neuCount,
                negCount
              ]
              : [1],

            backgroundColor: hasData
              ? [
                '#059669',
                '#d97706',
                '#dc2626'
              ]
              : ['#cbd5e1'],

            borderWidth: 0,

            hoverOffset: hasData
              ? 4
              : 0
          }
        ]
      },

      posCount,
      neuCount,
      negCount,

      promotersPct,
      passivesPct,
      detractorsPct,

      npsScore,

      avgRating:
        dateFilteredFeedbacks.length
          ? (
            dateFilteredFeedbacks.reduce(
              (sum, f) =>
                sum +
                (Number(f.rating) || 0),
              0
            ) /
            dateFilteredFeedbacks.length
          ).toFixed(1)
          : '0.0'
    };
  }, [dateFilteredFeedbacks]);

  // =========================================================
  // FILTER & SORT TABLE DATA
  // =========================================================

  const filteredTableData = useMemo(() => {
    let result = [
      ...dateFilteredFeedbacks
    ];

    if (sortMode === 'newest') {
      result.sort(
        (a, b) =>
          new Date(b.createdAt) -
          new Date(a.createdAt)
      );
    }

    if (sortMode === 'oldest') {
      result.sort(
        (a, b) =>
          new Date(a.createdAt) -
          new Date(b.createdAt)
      );
    }

    if (sortMode === 'highest') {
      result.sort(
        (a, b) =>
          (b.rating || 0) -
          (a.rating || 0)
      );
    }

    if (sortMode === 'lowest') {
      result.sort(
        (a, b) =>
          (a.rating || 0) -
          (b.rating || 0)
      );
    }

    return result;
  }, [
    dateFilteredFeedbacks,
    sortMode
  ]);

  // =========================================================
  // ADD DEPARTMENT
  // =========================================================

  const saveDept = async () => {
    const name =
      newDept.name.trim();

    if (!name) {
      alert(
        'Please enter department name'
      );
      return;
    }

    try {
      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/api/departments`,
        {
          method: 'POST',

          headers: {
            'Content-Type':
              'application/json'
          },

          body: JSON.stringify({
            name: name,

            description:
              newDept.desc.trim(),

            icon:
              'bi-building-fill'
          })
        }
      );

      const result =
        await response.json();

      if (
        !response.ok ||
        !result.success
      ) {
        alert(
          result.message ||
          'Failed to create department'
        );
        return;
      }

      alert(
        'Department added successfully'
      );

      setModalState(null);

      setNewDept({
        name: '',
        desc: ''
      });

      // Reload departments
      await fetchDepartments();
    } catch (error) {
      console.error(
        'Add department error:',
        error
      );

      alert(
        'Something went wrong while adding department'
      );
    }
  };

  // =========================================================
  // DELETE DEPARTMENT
  // =========================================================

  const deleteDepartment = async (deptId, deptName) => {
    try {
      console.log('Deleting department:', deptId, deptName);

      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/api/departments/${deptId}`,
        {
          method: 'DELETE'
        }
      );

      const result = await response.json();

      console.log('Delete department response:', result);

      if (!response.ok || !result.success) {
        alert(result.message || 'Failed to delete department');
        return;
      }

      // Remove from Admin screen immediately
      setDepartments(prev =>
        prev.filter(dept => Number(dept.id) !== Number(deptId))
      );

      // Remove from hospitalConfig
      if (updateConfig) {
        const updatedConfig = { ...hospitalConfig };

        delete updatedConfig[deptName];

        updateConfig(updatedConfig);
      }

      console.log('Department deleted successfully');

    } catch (error) {
      console.error('Delete department error:', error);
      alert('Failed to delete department');
    }
  };
  // =========================================================
  // ADD QUESTION
  // =========================================================

  const saveQuestion = async () => {
    const text = newQuestion.text.trim();

    if (!text || !newQuestion.dept) {
      alert('Please enter question and select a department.');
      return;
    }

    try {
      // Find the selected department from API-loaded departments
      const selectedDepartment = departments.find(
        dept => dept.name === newQuestion.dept
      );

      if (!selectedDepartment) {
        alert('Department not found.');
        return;
      }

      console.log('Selected department:', selectedDepartment);

      const questionData = {
        departmentId: selectedDepartment.id,
        questionText: text,
        type: newQuestion.type || 'emoji-5',
        options:
          newQuestion.type === 'select'
            ? ['Yes', 'No', 'May be']
            : null
      };

      console.log('Saving question:', questionData);

      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/api/admin/questions`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(questionData)
        }
      );

      const result = await response.json();

      console.log('Add question response:', result);

      if (!response.ok || !result.success) {
        alert(result.message || 'Failed to add question');
        return;
      }

      // Add the question to local hospitalConfig
      const updated = {
        ...hospitalConfig
      };

      const qObj = {
        id: result.data?.id,
        text: result.data?.questionText || text,
        type: result.data?.type || newQuestion.type || 'emoji-5',
        options:
          result.data?.options ||
          (newQuestion.type === 'select'
            ? ['Yes', 'No', 'May be']
            : null)
      };

      updated[newQuestion.dept].questions = [
        ...(updated[newQuestion.dept].questions || []),
        qObj
      ];

      // Update parent config
      if (updateConfig) {
        updateConfig(updated);
      }

      // Update Admin department cards
      setDepartments(prev =>
        prev.map(dept =>
          dept.name === newQuestion.dept
            ? {
              ...dept,
              questions: [
                ...(dept.questions || []),
                qObj
              ]
            }
            : dept
        )
      );

      // Close modal
      setModalState(null);

      // Reset form
      setNewQuestion({
        dept: '',
        text: '',
        type: 'emoji-5'
      });

      alert('Question added successfully.');

    } catch (error) {
      console.error('Add question error:', error);
      alert('Server connection failed.');
    }
  };
  // =========================================================
  // UPDATE QUESTION
  // =========================================================

  const updateSavedQuestion = async () => {

    const text = editingQuestion.text.trim();

    if (!text) {
      alert('Please enter question text');
      return;
    }

    if (!editingQuestion.questionId) {
      alert('Question ID is missing.');
      console.error(
        'Editing question:',
        editingQuestion
      );
      return;
    }

    try {

      console.log(
        'Updating question ID:',
        editingQuestion.questionId
      );

      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/api/questions/${editingQuestion.questionId}`,
        {
          method: 'PUT',

          headers: {
            'Content-Type': 'application/json'
          },

          body: JSON.stringify({
            questionText: text,

            type:
              editingQuestion.type ||
              'emoji-5',

            options:
              editingQuestion.type === 'select'
                ? ['Yes', 'No', 'May be']
                : null
          })
        }
      );

      const result = await response.json();

      console.log(
        'Update Question Response:',
        result
      );

      if (!response.ok || !result.success) {
        alert(
          result.message ||
          'Failed to update question'
        );
        return;
      }

      // Update hospitalConfig
      const updated = {
        ...hospitalConfig
      };

      const dept =
        updated[editingQuestion.dept];

      if (dept) {

        dept.questions =
          (dept.questions || []).map(
            (q) => {

              if (
                typeof q === 'object' &&
                q.id === editingQuestion.questionId
              ) {

                return {
                  id: result.data.id,
                  text: result.data.questionText,
                  type: result.data.type,
                  options: result.data.options
                };

              }

              return q;
            }
          );
      }

      // Update App state
      updateConfig(updated);

      // Update Admin state
      setDepartments(
        Object.entries(updated).map(
          ([name, data]) => ({
            id: data.id || name,
            name: name,
            icon:
              data.icon ||
              'bi-building-fill',
            description:
              data.description ||
              data.desc ||
              '',
            questions:
              data.questions || []
          })
        )
      );

      setModalState(null);

      setEditingQuestion({
        dept: '',
        departmentId: null,
        questionId: null,
        index: null,
        text: '',
        type: 'emoji-5',
        options: null
      });

      alert(
        'Question updated successfully'
      );

    } catch (error) {

      console.error(
        'Update question error:',
        error
      );

      alert(
        'Something went wrong while updating question'
      );
    }
  };


  // =========================================================
  // CONFIRM ACTION
  // =========================================================

  const deleteConfigItem = (
    msg,
    action
  ) => {
    setConfirmAction({
      msg,

      onConfirm: async () => {
        await action();

        setModalState(null);
      }
    });

    setModalState('confirm');
  };

  // =========================================================
  // DELETE SUBMISSION (server + UI)
  // =========================================================

  const handleDeleteSubmission = async (id) => {
    try {
      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/api/feedback/${id}`,
        { method: 'DELETE' }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        alert(result.message || 'Failed to delete submission');
        return;
      }

      setAdminFeedbacks((prev) => prev.filter((x) => x.id !== id));

      if (deleteFeedback) deleteFeedback(id);
    } catch (error) {
      console.error('Delete submission error:', error);
      alert('Server connection failed');
    }
  };

  // =========================================================
  // EXPORT CSV
  // =========================================================

  const exportCSV = (
    targetDept = 'ALL'
  ) => {
    const liveFeedbacks = adminFeedbacks.length > 0 ? adminFeedbacks : feedbacks;
    const dataToExport =
      targetDept === 'ALL'
        ? liveFeedbacks
        : liveFeedbacks.filter(
          f =>
            f.feedbackType ===
            targetDept
        );

    if (
      !dataToExport.length
    ) {
      return alert(
        `No feedback submissions available to export for ${targetDept === 'ALL'
          ? 'all departments'
          : targetDept +
          ' department'
        }.`
      );
    }

    let csv =
      '\uFEFFFeedback ID,Date,Department,Patient Name,Mobile,Age,Gender,Rating,Category,Comments,Recommend Score,Additional Questions\n';

    csv += dataToExport
      .map(f => {
        const dateStr =
          f.createdAt
            ? new Date(
              f.createdAt
            ).toLocaleDateString()
            : '';

        const name =
          (
            f.patientName ||
            ''
          ).replace(
            /"/g,
            '""'
          );

        const mobile =
          f.mobile || '';

        const comments =
          (
            f.feedbackText ||
            ''
          )
            .replace(
              /"/g,
              '""'
            )
            .replace(
              /\n/g,
              ' '
            );

        const nps =
          f.recommendScore !==
            undefined &&
            f.recommendScore !==
            null
            ? f.recommendScore
            : '';

        const allAnswers = {
          ...(f.customAnswers ||
            {}),
          ...(f.questionAnswers ||
            {})
        };

        const customAns =
          Object.entries(
            allAnswers
          )
            .map(
              ([k, v]) =>
                `${k}: ${v}`
            )
            .join(' | ')
            .replace(
              /"/g,
              '""'
            );

        return `"${f.id}","${dateStr}","${f.feedbackType}","${name}","${mobile}","${f.age || ''}","${f.gender || ''}","${f.rating || ''}","${f.category || ''}","${comments}","${nps}","${customAns}"`;
      })
      .join('\n');

    const blob = new Blob(
      [csv],
      {
        type:
          'text/csv;charset=utf-8;'
      }
    );

    const url =
      URL.createObjectURL(blob);

    const link =
      document.createElement(
        'a'
      );

    link.href = url;

    const fileNameSuffix =
      targetDept === 'ALL'
        ? 'All_Depts'
        : targetDept.replace(
          /\s+/g,
          '_'
        );

    link.download =
      `Hospital_Feedback_Export_${fileNameSuffix}_${new Date()
        .toISOString()
        .slice(0, 10)}.csv`;

    link.click();

    URL.revokeObjectURL(url);
  };

  // =========================================================
  // RETURN
  // =========================================================

  return (
    <div className="container-fluid py-4 px-md-5 mt-4">

      {/* =====================================================
          TOP HEADER
      ===================================================== */}

      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4 gap-3">

        <div>
          <h2 className="fw-bold text-main m-0 d-flex align-items-center gap-2">
            <i className="bi bi-graph-up-arrow text-primary"></i>

            Analytics & Management Dashboard
          </h2>

          <p className="text-muted m-0">
            Real-time patient feedback performance overview
          </p>
        </div>

        <div className="d-flex gap-2 align-items-center">

          {feedbacks.length === 0 &&
            seedDemoData && (
              <button
                onClick={
                  seedDemoData
                }
                className="btn btn-outline-primary rounded-pill px-4 shadow-sm fw-medium"
              >
                <i className="bi bi-magic me-1"></i>

                Load Demo Data
              </button>
            )}

        </div>
      </div>

      {/* =====================================================
          OVERVIEW STAT CARDS
      ===================================================== */}

      <div className="row g-4 mb-5">

        <div className="col-lg col-md-4 col-sm-6">
          <div className="glass stat-card card p-4 h-100">

            <h6 className="text-muted fw-semibold mb-2">
              Total Submissions
            </h6>

            <h2 className="text-primary fw-bold mb-0">
              {
                dashboardData.totalSubmissions
              }
            </h2>

          </div>
        </div>


        <div className="col-lg col-md-4 col-sm-6">
          <div className="glass stat-card card p-4 h-100 border-info">

            <h6 className="text-muted fw-semibold mb-2">
              Active Departments
            </h6>

            <h2 className="text-info fw-bold mb-0">
              {
                departments.length
              }
            </h2>

          </div>
        </div>


        <div className="col-lg col-md-4 col-sm-6">
          <div className="glass stat-card card p-4 h-100 border-success">

            <h6 className="text-muted fw-semibold mb-2">
              Positive Responses
            </h6>

            <h2 className="text-success fw-bold mb-0">
              {
                dashboardData.positiveResponses
              }
            </h2>

          </div>
        </div>


        <div className="col-lg col-md-4 col-sm-6">
          <div className="glass stat-card card p-4 h-100 border-warning">

            <h6 className="text-muted fw-semibold mb-2">
              Average Rating
            </h6>

            <h2 className="text-warning fw-bold mb-0">

              {
                dashboardData.averageRating
              }

              <i className="bi bi-star-fill fs-4 ms-1"></i>

            </h2>

          </div>
        </div>


        <div className="col-lg col-md-4 col-sm-6">
          <div className="glass stat-card card p-4 h-100 border-primary">

            <h6 className="text-muted fw-semibold mb-2">
              Overall NPS Score
            </h6>

            <h2
              className={`fw-bold mb-0 ${chartData.npsScore ===
                'N/A'
                ? 'text-muted'
                : chartData.npsScore >=
                  50
                  ? 'text-success'
                  : chartData.npsScore >=
                    0
                    ? 'text-primary'
                    : 'text-danger'
                }`}
            >

              {chartData.npsScore !==
                'N/A'
                ? chartData.npsScore >
                  0
                  ? `+${chartData.npsScore}`
                  : chartData.npsScore
                : 'N/A'}

            </h2>

          </div>
        </div>

      </div>


      {/* =====================================================
          ANALYTICS CHARTS
      ===================================================== */}

      <div className="row g-4 mb-5">

        <div className="col-lg-8">
          <div className="glass card p-4 h-100">

            <h5 className="mb-4 fw-bold text-main">
              Feedback Submission Trend (6 Months)
            </h5>

            <div
              className="chart-container"
              style={{
                height: '300px'
              }}
            >
              <Line
                data={
                  chartData.lineData
                }
                options={{
                  responsive: true,
                  maintainAspectRatio:
                    false
                }}
              />
            </div>

          </div>
        </div>


        <div className="col-lg-4">
          <div className="glass card p-4 h-100">

            <h5 className="mb-4 fw-bold text-main">
              Sentiment Breakdown
            </h5>

            <div
              className="chart-container"
              style={{
                height: '300px'
              }}
            >
              <Doughnut
                data={
                  chartData.pieData
                }
                options={{
                  responsive: true,
                  maintainAspectRatio:
                    false
                }}
              />
            </div>

          </div>
        </div>

      </div>


      {/* =====================================================
          NPS OVERVIEW
      ===================================================== */}

      <div className="glass card p-4 mb-5 border-0">

        <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-2 border-bottom pb-3">

          <h5 className="fw-bold text-main m-0 d-flex align-items-center gap-2">

            <i className="bi bi-heart-pulse text-danger"></i>

            Net Promoter Score (NPS) Analysis

          </h5>

          <span className="text-muted small fw-semibold bg-light px-3 py-1 rounded-pill">

            Formula: NPS = % Promoters − % Detractors

          </span>

        </div>


        <div className="row g-4 align-items-center">

          <div className="col-12">

            <div className="row text-center mb-3">

              <div className="col-4">

                <span
                  className="fw-bold fs-4"
                  style={{
                    color: '#dc2626'
                  }}
                >
                  {
                    chartData.detractorsPct
                  }%
                </span>

                <span className="d-block text-muted small fw-semibold">
                  😠 Detractors
                </span>

              </div>


              <div className="col-4">

                <span className="text-secondary fw-bold fs-4">
                  {
                    chartData.passivesPct
                  }%
                </span>

                <span className="d-block text-muted small fw-semibold">
                  😐 Passives
                </span>

              </div>


              <div className="col-4">

                <span
                  className="fw-bold fs-4"
                  style={{
                    color: '#eab308'
                  }}
                >
                  {
                    chartData.promotersPct
                  }%
                </span>

                <span className="d-block text-muted small fw-semibold">
                  😄 Promoters
                </span>

              </div>

            </div>


            <div
              className="progress rounded-pill mb-3"
              style={{
                height: '14px'
              }}
            >

              <div
                className="progress-bar"
                style={{
                  width: `${chartData.detractorsPct}%`,
                  backgroundColor:
                    '#dc2626'
                }}
                title={`Detractors: ${chartData.detractorsPct}%`}
              ></div>


              <div
                className="progress-bar"
                style={{
                  width: `${chartData.passivesPct}%`,
                  backgroundColor:
                    '#6b7280'
                }}
                title={`Passives: ${chartData.passivesPct}%`}
              ></div>


              <div
                className="progress-bar"
                style={{
                  width: `${chartData.promotersPct}%`,
                  backgroundColor:
                    '#eab308'
                }}
                title={`Promoters: ${chartData.promotersPct}%`}
              ></div>

            </div>


            <div
              className="row g-2"
              style={{
                fontSize:
                  '0.85rem'
              }}
            >

              <div className="col-md-4">
                <div className="p-2 border-start border-danger border-3 bg-light rounded-end h-100">

                  <strong>
                    Detractors (0-6):
                  </strong>

                  {' '}
                  Dissatisfied patients who had a poor experience and are unlikely to recommend.

                </div>
              </div>


              <div className="col-md-4">
                <div className="p-2 border-start border-secondary border-3 bg-light rounded-end h-100">

                  <strong>
                    Passives (7-8):
                  </strong>

                  {' '}
                  Satisfied but not highly enthusiastic; vulnerable to other providers.

                </div>
              </div>


              <div className="col-md-4">
                <div className="p-2 border-start border-warning border-3 bg-light rounded-end h-100">

                  <strong>
                    Promoters (9-10):
                  </strong>

                  {' '}
                  Highly satisfied patients who had a positive experience and are likely to recommend.

                </div>
              </div>

            </div>

          </div>

        </div>

      </div>


      {/* =====================================================
          DEPARTMENT & QUESTION CONFIGURATION
      ===================================================== */}

      <div className="glass card p-4 mb-5 border-primary border-2">

        <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">

          <div>

            <h5 className="mb-1 fw-bold text-primary">

              <i className="bi bi-gear-fill me-2"></i>

              Department & Questionnaires Config

            </h5>

            <p className="text-muted small m-0">
              Customize feedback questions for each hospital department
            </p>

          </div>


          <button
            className="btn btn-primary rounded-pill fw-medium shadow-sm"
            onClick={() =>
              setModalState(
                'addDept'
              )
            }
          >

            <i className="bi bi-plus-circle me-1"></i>

            New Department

          </button>

        </div>


        {/* =====================================================
            DEPARTMENT CARDS
        ===================================================== */}

        <div className="row g-4">

          {departments.length >
            0 ? (

            departments.map(
              (department) => (

                <div
                  className="col-md-6 col-lg-4"
                  key={department.id}
                >

                  <div className="card bg-light border-0 shadow-sm h-100 p-3">

                    {/* Department Header */}

                    <div className="d-flex justify-content-between align-items-center mb-3">

                      <h6 className="fw-bold m-0 text-main d-flex align-items-center">

                        <i
                          className={`bi ${department.icon ||
                            'bi-building-fill'
                            } text-primary me-2 fs-5`}
                        ></i>

                        {
                          department.name
                        }

                      </h6>


                      {/* Delete Department */}

                      <button
                        className="btn btn-sm btn-outline-danger border-0"
                        title={`Delete ${department.name}`}
                        onClick={() =>
                          deleteConfigItem(
                            `Delete ${department.name} department and all its questions?`,
                            () =>
                              deleteDepartment(
                                department.id,
                                department.name
                              )
                          )
                        }
                      >

                        <i className="bi bi-trash-fill"></i>

                      </button>

                    </div>


                    {/* Questions */}

                    <div className="mb-3">

                      {(
                        department.questions ||
                        []
                      ).map(
                        (q, idx) => {

                          const qText =
                            typeof q === 'object'
                              ? q.text
                              : q;

                          const qType =
                            typeof q === 'object'
                              ? q.type || 'emoji-5'
                              : 'emoji-5';

                          const qId =
                            typeof q === 'object'
                              ? q.id
                              : null;


                          let badgeColor =
                            'bg-primary-subtle text-primary';

                          let badgeText =
                            '5 Emojis';


                          if (
                            qType ===
                            'emoji-5-na'
                          ) {
                            badgeColor =
                              'bg-info-subtle text-info';

                            badgeText =
                              '5 Emojis + N/A';
                          } else if (
                            qType ===
                            'select'
                          ) {
                            badgeColor =
                              'bg-success-subtle text-success';

                            badgeText =
                              'Yes/No/Maybe';
                          } else if (
                            qType ===
                            'emoji-3'
                          ) {
                            badgeColor =
                              'bg-warning-subtle text-warning';

                            badgeText =
                              '3 Emojis';
                          }


                          return (
                            <div
                              key={`${department.name}-q-${idx}`}
                              className="d-flex justify-content-between align-items-center bg-white border rounded p-2 mb-2 shadow-sm"
                            >

                              <div className="d-flex flex-column">

                                <span
                                  className="small fw-medium text-main"
                                  style={{
                                    fontSize:
                                      '0.85rem'
                                  }}
                                >
                                  {
                                    qText
                                  }
                                </span>


                                <span
                                  className={`badge ${badgeColor} rounded-pill mt-1`}
                                  style={{
                                    fontSize:
                                      '0.65rem',
                                    alignSelf:
                                      'start'
                                  }}
                                >
                                  {
                                    badgeText
                                  }
                                </span>

                              </div>


                              <div className="d-flex align-items-center gap-1">


                                {/* Edit Question */}

                                {/* Edit Question */}

                                <button
                                  className="btn btn-sm text-primary border-0 py-0 px-1"
                                  title="Edit question"
                                  onClick={() => {

                                    console.log('EDIT QUESTION:', {
                                      id: qId,
                                      department: department.name,
                                      index: idx,
                                      text: qText,
                                      type: qType
                                    });

                                    setEditingQuestion({
                                      questionId: qId,
                                      dept: department.name,
                                      departmentId: department.id,
                                      index: idx,
                                      text: qText,
                                      type: qType,
                                      options:
                                        typeof q === 'object'
                                          ? q.options
                                          : null
                                    });

                                    setModalState('editQuestion');

                                  }}
                                >
                                  <i
                                    className="bi bi-pencil-fill"
                                    style={{
                                      fontSize: '0.85rem'
                                    }}
                                  ></i>
                                </button>


                                {/* Delete Question */}

                                <button
                                  className="btn btn-sm text-danger border-0 py-0 px-1"
                                  title="Remove question"
                                  onClick={() =>
                                    deleteConfigItem(
                                      `Remove question "${qText}"?`,
                                      () => {

                                        const updated =
                                        {
                                          ...hospitalConfig
                                        };

                                        if (
                                          updated[
                                          department.name
                                          ]
                                        ) {

                                          if (
                                            !updated[
                                              department.name
                                            ].questions
                                          ) {
                                            updated[
                                              department.name
                                            ].questions =
                                              [];
                                          }

                                          updated[
                                            department.name
                                          ].questions.splice(
                                            idx,
                                            1
                                          );

                                          updateConfig(
                                            updated
                                          );

                                          // Refresh local state
                                          // setDepartments(
                                          //   Object.entries(
                                          //     updated
                                          //   ).map(
                                          //     (
                                          //       [
                                          //         name,
                                          //         data
                                          //       ]
                                          //     ) => ({
                                          //       id:
                                          //         data.id ||
                                          //         name,

                                          //       name,

                                          //       icon:
                                          //         data.icon ||
                                          //         'bi-building-fill',

                                          //       description:
                                          //         data.description ||
                                          //         '',

                                          //       questions:
                                          //         data.questions ||
                                          //         []
                                          //     })
                                          //   )
                                          // );
                                        }
                                      }
                                    )
                                  }
                                >

                                  <i className="bi bi-x-circle-fill"></i>

                                </button>

                              </div>

                            </div>
                          );
                        }
                      )}

                    </div>


                    {/* Add Question */}

                    <button
                      className="btn btn-sm btn-outline-primary w-100 mt-auto rounded-pill fw-medium bg-white"
                      onClick={() => {

                        setNewQuestion(
                          {
                            dept:
                              department.name,

                            text: '',

                            type:
                              'emoji-5'
                          }
                        );

                        setModalState(
                          'addQuestion'
                        );

                      }}
                    >

                      <i className="bi bi-plus-circle me-1"></i>

                      Add Question

                    </button>

                  </div>

                </div>

              )
            )

          ) : (

            <div className="col-12">

              <div className="text-center py-5 text-muted">

                <i
                  className="bi bi-building fs-1 d-block mb-3"
                ></i>

                <h6>
                  No departments found
                </h6>

                <p className="small">
                  Click "New Department" to create your first department.
                </p>

              </div>

            </div>

          )}

        </div>

      </div>


      {/* =====================================================
          SUBMISSIONS DATA TABLE
      ===================================================== */}

      <div className="glass card p-4 mb-5">

        <div className="d-flex flex-column flex-lg-row justify-content-between align-items-lg-center mb-4 gap-3">

          <div>

            <h5 className="mb-0 fw-bold text-main">
              Patient Submissions Data
            </h5>

            <span className="text-muted small">

              Showing{' '}
              {
                filteredTableData.length
              }{' '}
              of{' '}
              {
                adminFeedbacks.length
              }{' '}
              records

            </span>

          </div>


          {/* Filter Toolbar */}

          <div
            className="d-flex flex-wrap gap-2 align-items-center justify-content-lg-end"
            style={{
              zIndex: 10
            }}
          >

            {/* Date Filters */}

            <div className="d-flex align-items-center gap-1 bg-white border rounded px-2 py-1 shadow-sm">

              <span className="small text-muted fw-bold">
                From:
              </span>

              <input
                type="date"
                className="form-control form-control-sm border-0 p-0 shadow-none"
                value={fromDate}
                onChange={e =>
                  setFromDate(
                    e.target.value
                  )
                }
                style={{
                  width: '115px',
                  fontSize:
                    '0.85rem',
                  outline: 'none'
                }}
              />

              <span className="small text-muted fw-bold ms-1">
                To:
              </span>

              <input
                type="date"
                className="form-control form-control-sm border-0 p-0 shadow-none"
                value={toDate}
                onChange={e =>
                  setToDate(
                    e.target.value
                  )
                }
                style={{
                  width: '115px',
                  fontSize:
                    '0.85rem',
                  outline: 'none'
                }}
              />

              {(fromDate ||
                toDate) && (
                  <button
                    type="button"
                    className="btn btn-sm btn-link text-danger p-0 ms-1 border-0"
                    onClick={() => {
                      setFromDate('');
                      setToDate('');
                    }}
                    title="Clear dates"
                  >
                    <i className="bi bi-x-circle-fill"></i>
                  </button>
                )}

            </div>


            {/* Filter Dropdown */}

            <div className="dropdown position-relative">

              <button
                className="btn btn-outline-primary dropdown-toggle d-flex align-items-center gap-2 fw-medium shadow-sm"
                type="button"
                onClick={() =>
                  setFilterDropdownOpen(
                    !filterDropdownOpen
                  )
                }
              >

                <i className="bi bi-funnel-fill"></i>

                Filter & Sort

                {(uncheckedDepts.length >
                  0 ||
                  uncheckedSentiments.length >
                  0) && (
                    <span
                      className="badge bg-danger rounded-pill"
                      style={{
                        fontSize:
                          '0.7rem'
                      }}
                    >
                      !
                    </span>
                  )}

              </button>


              {filterDropdownOpen && (
                <>

                  <div
                    className="position-fixed top-0 start-0 end-0 bottom-0"
                    style={{
                      zIndex: 999
                    }}
                    onClick={() =>
                      setFilterDropdownOpen(
                        false
                      )
                    }
                  ></div>


                  <div
                    className="dropdown-menu show p-3 shadow-lg border-0 rounded-3 mt-2 position-absolute end-0"
                    style={{
                      zIndex: 1000,
                      minWidth:
                        '280px',
                      backgroundColor:
                        '#ffffff',
                      border:
                        '1px solid rgba(0,0,0,0.1)'
                    }}
                  >

                    {/* Sort */}

                    <h6 className="dropdown-header px-0 fw-bold text-primary mb-2 border-bottom pb-1">
                      Sort By
                    </h6>

                    <div className="mb-3">

                      {[
                        {
                          value:
                            'newest',
                          label:
                            'Newest First'
                        },
                        {
                          value:
                            'oldest',
                          label:
                            'Oldest First'
                        },
                        {
                          value:
                            'highest',
                          label:
                            'Highest Rating'
                        },
                        {
                          value:
                            'lowest',
                          label:
                            'Lowest Rating'
                        }
                      ].map(
                        opt => (
                          <div
                            className="form-check mb-1"
                            key={
                              opt.value
                            }
                          >

                            <input
                              className="form-check-input"
                              type="radio"
                              name="sortModeRadio"
                              id={`sort-${opt.value}`}
                              value={
                                opt.value
                              }
                              checked={
                                sortMode ===
                                opt.value
                              }
                              onChange={() =>
                                setSortMode(
                                  opt.value
                                )
                              }
                            />

                            <label
                              className="form-check-label small fw-medium text-main"
                              htmlFor={`sort-${opt.value}`}
                            >
                              {
                                opt.label
                              }
                            </label>

                          </div>
                        )
                      )}

                    </div>


                    {/* Departments */}

                    <h6 className="dropdown-header px-0 fw-bold text-primary mb-2 border-bottom pb-1">
                      Departments
                    </h6>

                    <div
                      className="mb-3"
                      style={{
                        maxHeight:
                          '150px',
                        overflowY:
                          'auto'
                      }}
                    >

                      {Object.keys(
                        hospitalConfig
                      ).map(
                        dept => {

                          const isChecked =
                            !uncheckedDepts.includes(
                              dept
                            );

                          return (
                            <div
                              className="form-check mb-1"
                              key={
                                dept
                              }
                            >

                              <input
                                className="form-check-input"
                                type="checkbox"
                                id={`filter-dept-${dept}`}
                                checked={
                                  isChecked
                                }
                                onChange={() => {

                                  if (
                                    isChecked
                                  ) {
                                    setUncheckedDepts(
                                      [
                                        ...uncheckedDepts,
                                        dept
                                      ]
                                    );
                                  } else {
                                    setUncheckedDepts(
                                      uncheckedDepts.filter(
                                        d =>
                                          d !==
                                          dept
                                      )
                                    );
                                  }

                                }}
                              />

                              <label
                                className="form-check-label small fw-medium text-main"
                                htmlFor={`filter-dept-${dept}`}
                              >
                                {
                                  dept
                                }
                              </label>

                            </div>
                          );
                        }
                      )}

                    </div>


                    {/* Sentiments */}

                    <h6 className="dropdown-header px-0 fw-bold text-primary mb-2 border-bottom pb-1">
                      Sentiments
                    </h6>

                    <div>

                      {[
                        {
                          value:
                            'Positive',
                          label:
                            '😊 Positive'
                        },
                        {
                          value:
                            'Neutral',
                          label:
                            '😐 Neutral'
                        },
                        {
                          value:
                            'Negative',
                          label:
                            '😞 Negative'
                        }
                      ].map(
                        opt => {

                          const isChecked =
                            !uncheckedSentiments.includes(
                              opt.value
                            );

                          return (
                            <div
                              className="form-check mb-1"
                              key={
                                opt.value
                              }
                            >

                              <input
                                className="form-check-input"
                                type="checkbox"
                                id={`filter-sent-${opt.value}`}
                                checked={
                                  isChecked
                                }
                                onChange={() => {

                                  if (
                                    isChecked
                                  ) {
                                    setUncheckedSentiments(
                                      [
                                        ...uncheckedSentiments,
                                        opt.value
                                      ]
                                    );
                                  } else {
                                    setUncheckedSentiments(
                                      uncheckedSentiments.filter(
                                        s =>
                                          s !==
                                          opt.value
                                      )
                                    );
                                  }

                                }}
                              />

                              <label
                                className="form-check-label small fw-medium text-main"
                                htmlFor={`filter-sent-${opt.value}`}
                              >
                                {
                                  opt.label
                                }
                              </label>

                            </div>
                          );
                        }
                      )}

                    </div>

                  </div>

                </>
              )}

            </div>


            {/* Export */}

            <div className="d-flex align-items-center gap-2">

              <div className="d-flex align-items-center gap-1 bg-white border rounded px-2 py-1 shadow-sm">

                <span className="small text-muted fw-bold me-1">
                  Export:
                </span>

                <select
                  className="form-select form-select-sm border-0 p-0 shadow-none"
                  style={{
                    width:
                      '130px',
                    fontSize:
                      '0.85rem',
                    outline:
                      'none'
                  }}
                  value={
                    exportDept
                  }
                  onChange={e =>
                    setExportDept(
                      e.target.value
                    )
                  }
                >

                  <option value="ALL">
                    All Depts
                  </option>

                  {Object.keys(
                    hospitalConfig
                  ).map(d => (
                    <option
                      key={d}
                      value={d}
                    >
                      {d}
                    </option>
                  ))}

                </select>

              </div>


              <button
                onClick={() =>
                  exportCSV(
                    exportDept
                  )
                }
                className="btn btn-success rounded-pill px-3 py-2 fs-6 shadow-sm fw-bold d-flex align-items-center gap-1"
              >

                <i className="bi bi-file-earmark-spreadsheet"></i>

                Export

              </button>

            </div>

          </div>

        </div>


        {/* =====================================================
            TABLE
        ===================================================== */}

        <div className="table-responsive">

          <table className="table table-hover align-middle mb-0">

            <thead className="table-light">

              <tr>

                <th>
                  Date
                </th>

                <th>
                  Dept
                </th>

                <th>
                  Patient Name
                </th>

                <th>
                  Rating
                </th>

                <th>
                  Sentiment
                </th>

                <th>
                  NPS
                </th>

                <th className="w-25">
                  Comments
                </th>

                <th className="text-end">
                  Actions
                </th>

              </tr>

            </thead>


            <tbody>

              {filteredTableData.length >
                0 ? (

                filteredTableData.map(
                  f => (

                    <tr key={f.id}>

                      <td className="text-muted small">

                        {f.createdAt
                          ? new Date(
                            f.createdAt
                          ).toLocaleDateString()
                          : 'N/A'}

                      </td>


                      <td>

                        <span className="badge bg-primary-subtle text-primary rounded-pill px-3 py-1">

                          {
                            f.feedbackType
                          }

                        </span>

                      </td>


                      <td className="fw-medium">

                        {
                          f.patientName
                        }

                      </td>


                      <td className="text-warning">

                        {'★'.repeat(
                          f.rating ||
                          0
                        )}

                        <span className="text-muted opacity-25">

                          {'★'.repeat(
                            Math.max(
                              0,
                              5 -
                              (f.rating ||
                                0)
                            )
                          )}

                        </span>

                      </td>


                      <td>

                        <span
                          className={`badge rounded-pill px-3 py-1 ${f.category ===
                            'Positive'
                            ? 'bg-success-subtle text-success'
                            : f.category ===
                              'Negative'
                              ? 'bg-danger-subtle text-danger'
                              : 'bg-warning-subtle text-warning'
                            }`}
                        >

                          {
                            f.category
                          }

                        </span>

                      </td>


                      <td>

                        {f.recommendScore !==
                          undefined &&
                          f.recommendScore !==
                          null ? (

                          <span
                            className={`badge rounded-pill px-3 py-1 fw-bold ${Number(
                              f.recommendScore
                            ) >= 9
                              ? 'bg-success text-white'
                              : Number(
                                f.recommendScore
                              ) >= 7
                                ? 'bg-warning text-dark'
                                : 'bg-danger text-white'
                              }`}
                          >

                            {
                              f.recommendScore
                            }

                          </span>

                        ) : (

                          <span className="text-muted small">
                            N/A
                          </span>

                        )}

                      </td>


                      <td
                        className="text-truncate"
                        style={{
                          maxWidth:
                            '240px'
                        }}
                        title={
                          f.feedbackText
                        }
                      >

                        {f.feedbackText || (
                          <em className="text-muted">
                            No comments
                          </em>
                        )}

                      </td>


                      <td className="text-end">

                        <div className="d-flex justify-content-end gap-1">

                          {/* View */}

                          <button
                            className="btn btn-sm btn-outline-primary rounded-circle"
                            title="View Full Submission"
                            onClick={() => {

                              setSelectedSubmission(
                                f
                              );

                              setModalState(
                                'viewDetail'
                              );

                            }}
                          >

                            <i className="bi bi-eye"></i>

                          </button>


                          {/* Delete Feedback */}

                          {deleteFeedback && (
                            <button
                              className="btn btn-sm btn-outline-danger rounded-circle"
                              title="Delete Submission"
                              onClick={() =>
                                deleteConfigItem(
                                  `Permanently delete submission ${f.id}?`,
                                  () =>
                                    handleDeleteSubmission(
                                      f.id
                                    )
                                )
                              }
                            >

                              <i className="bi bi-trash"></i>

                            </button>
                          )}

                        </div>

                      </td>

                    </tr>

                  )
                )

              ) : (

                <tr>

                  <td
                    colSpan="8"
                    className="text-center py-4 text-muted"
                  >

                    <i className="bi bi-inbox fs-2 d-block mb-2"></i>

                    No matching feedback submissions found.

                  </td>

                </tr>

              )}

            </tbody>

          </table>

        </div>

      </div>


      {/* =====================================================
          MODAL BACKDROP
      ===================================================== */}

      {modalState && (
        <div
          className="modal-backdrop fade show"
          onClick={() =>
            setModalState(
              null
            )
          }
        ></div>
      )}


      {/* =====================================================
          VIEW DETAIL MODAL
      ===================================================== */}

      {modalState ===
        'viewDetail' &&
        selectedSubmission && (

          <div
            className="modal fade show d-block"
            tabIndex="-1"
          >

            <div className="modal-dialog modal-dialog-centered modal-lg">

              <div className="modal-content shadow-lg p-4">

                <div className="modal-header border-0 pb-0">

                  <h5 className="fw-bold text-primary m-0">

                    <i className="bi bi-file-earmark-text me-2"></i>

                    Feedback Detail (
                    {
                      selectedSubmission.id
                    }
                    )

                  </h5>

                  <button
                    type="button"
                    className="btn-close"
                    onClick={() =>
                      setModalState(
                        null
                      )
                    }
                  ></button>

                </div>


                <div className="modal-body py-4">

                  <div className="row g-3 mb-4 bg-light p-3 rounded-3">

                    <div className="col-6 col-md-3">

                      <span className="text-muted small d-block">
                        Department
                      </span>

                      <strong>
                        {
                          selectedSubmission.feedbackType
                        }
                      </strong>

                    </div>


                    <div className="col-6 col-md-3">

                      <span className="text-muted small d-block">
                        Patient Name
                      </span>

                      <strong>
                        {
                          selectedSubmission.patientName
                        }
                      </strong>

                    </div>


                    <div className="col-6 col-md-3">

                      <span className="text-muted small d-block">
                        Mobile
                      </span>

                      <strong>
                        {
                          selectedSubmission.mobile ||
                          'Not provided'
                        }
                      </strong>

                    </div>


                    <div className="col-6 col-md-3">

                      <span className="text-muted small d-block">
                        Age / Gender
                      </span>

                      <strong>

                        {selectedSubmission.age
                          ? `${selectedSubmission.age} yrs`
                          : 'N/A'}

                        {' / '}

                        {
                          selectedSubmission.gender
                        }

                      </strong>

                    </div>

                  </div>


                  <div className="d-flex justify-content-between align-items-center mb-4 p-3 bg-primary-subtle rounded-3 text-primary">

                    <div>

                      <span className="small d-block fw-bold text-uppercase opacity-75">
                        Overall Experience Rating
                      </span>

                      <h4 className="fw-bold m-0 text-warning">

                        {'★'.repeat(
                          selectedSubmission.rating ||
                          0
                        )}

                        <span className="fs-5 text-dark ms-2">

                          (
                          {
                            selectedSubmission.rating
                          }{' '}
                          / 5)

                        </span>

                      </h4>

                    </div>


                    <span
                      className={`badge rounded-pill fs-6 px-3 py-2 ${selectedSubmission.category ===
                        'Positive'
                        ? 'bg-success text-white'
                        : selectedSubmission.category ===
                          'Negative'
                          ? 'bg-danger text-white'
                          : 'bg-warning text-dark'
                        }`}
                    >

                      {
                        selectedSubmission.category
                      }{' '}
                      Sentiment

                    </span>

                  </div>


                  <h6 className="fw-bold text-main mb-2">
                    Service Questionnaire Ratings
                  </h6>


                  <div className="row g-2 mb-4">

                    {Object.entries(
                      selectedSubmission.questionAnswers ||
                      {}
                    ).map(
                      (
                        [q, val],
                        idx
                      ) => (

                        <div
                          className="col-md-6"
                          key={idx}
                        >

                          <div className="d-flex justify-content-between align-items-center bg-white border p-2 rounded small">

                            <span className="text-muted">
                              {q}
                            </span>

                            <span className="fw-bold text-primary">
                              {
                                val ||
                                'Not rated'
                              }
                            </span>

                          </div>

                        </div>

                      )
                    )}

                  </div>


                  <h6 className="fw-bold text-main mb-2">
                    Patient Comments & Suggestions
                  </h6>

                  <div className="bg-light p-3 rounded border text-main mb-4">

                    {
                      selectedSubmission.feedbackText ? (
                        selectedSubmission.feedbackText
                      ) : (
                        <em className="text-muted">
                          No additional comments provided.
                        </em>
                      )
                    }

                  </div>


                  {/* Custom Answers */}

                  {selectedSubmission.customAnswers &&
                    Object.keys(
                      selectedSubmission.customAnswers
                    ).length >
                    0 && (

                      <div className="mb-4 bg-light p-3 rounded border">

                        <h6 className="fw-bold text-main mb-2 small text-uppercase opacity-75">
                          Additional Department Answers
                        </h6>


                        <div className="row g-2">

                          {Object.entries(
                            selectedSubmission.customAnswers
                          ).map(
                            (
                              [
                                key,
                                val
                              ],
                              idx
                            ) => {

                              const deptConfig =
                                hospitalConfig[
                                selectedSubmission.feedbackType
                                ];

                              const qObj =
                                deptConfig?.customQuestions?.find(
                                  q =>
                                    q.id ===
                                    key
                                );

                              const questionText =
                                qObj
                                  ? qObj.text
                                  : key;

                              return (
                                <div
                                  className="col-12"
                                  key={idx}
                                >

                                  <div className="d-flex justify-content-between align-items-center bg-white p-2 rounded small border">

                                    <span className="text-muted fw-semibold">
                                      {
                                        questionText
                                      }
                                    </span>

                                    <span className="fw-bold text-primary">
                                      {
                                        val ||
                                        'Not answered'
                                      }
                                    </span>

                                  </div>

                                </div>
                              );
                            }
                          )}

                        </div>

                      </div>

                    )}


                  {/* NPS */}

                  {selectedSubmission.recommendScore !==
                    undefined &&
                    selectedSubmission.recommendScore !==
                    null && (

                      <div className="p-3 bg-light rounded-3 border">

                        <span className="text-muted small d-block mb-1 fw-bold text-uppercase opacity-75">
                          Recommendation Score (NPS)
                        </span>

                        <div className="d-flex align-items-center gap-2">

                          <span className="badge bg-primary fs-6 px-3 py-2 rounded-pill">

                            {
                              selectedSubmission.recommendScore
                            }{' '}
                            / 10

                          </span>

                          <span
                            className="fw-semibold text-main"
                            style={{
                              fontSize:
                                '0.95rem'
                            }}
                          >

                            {Number(
                              selectedSubmission.recommendScore
                            ) >= 9
                              ? '😊 Happy (Likely to recommend)'
                              : Number(
                                selectedSubmission.recommendScore
                              ) >= 7
                                ? '😐 Neutral'
                                : '😞 Sad (Unlikely to recommend)'}

                          </span>

                        </div>

                      </div>

                    )}

                </div>


                <div className="modal-footer border-0 pt-0">

                  <button
                    className="btn btn-secondary rounded-pill px-4"
                    onClick={() =>
                      setModalState(
                        null
                      )
                    }
                  >
                    Close
                  </button>

                </div>

              </div>

            </div>

          </div>

        )}


      {/* =====================================================
          ADD DEPARTMENT MODAL
      ===================================================== */}

      {modalState ===
        'addDept' && (

          <div
            className="modal fade show d-block"
            tabIndex="-1"
          >

            <div className="modal-dialog modal-dialog-centered">

              <div className="modal-content shadow-lg p-4">

                <h5 className="fw-bold mb-3">
                  Add New Department
                </h5>


                <input
                  type="text"
                  value={
                    newDept.name
                  }
                  onChange={e =>
                    setNewDept({
                      ...newDept,
                      name:
                        e.target.value
                    })
                  }
                  className="form-control mb-3"
                  placeholder="Department Name (e.g. Optical Store)"
                  autoFocus
                />


                <input
                  type="text"
                  value={
                    newDept.desc
                  }
                  onChange={e =>
                    setNewDept({
                      ...newDept,
                      desc:
                        e.target.value
                    })
                  }
                  className="form-control mb-4"
                  placeholder="Description"
                />


                <div className="d-flex justify-content-end gap-2">

                  <button
                    className="btn btn-light rounded-pill px-4"
                    onClick={() =>
                      setModalState(
                        null
                      )
                    }
                  >
                    Cancel
                  </button>


                  <button
                    className="btn btn-primary rounded-pill px-4"
                    onClick={
                      saveDept
                    }
                  >
                    Save Department
                  </button>

                </div>

              </div>

            </div>

          </div>

        )}


      {/* =====================================================
          ADD QUESTION MODAL
      ===================================================== */}

      {modalState ===
        'addQuestion' && (

          <div
            className="modal fade show d-block"
            tabIndex="-1"
          >

            <div className="modal-dialog modal-dialog-centered">

              <div className="modal-content shadow-lg p-4">

                <h5 className="fw-bold mb-3">
                  Add Question (
                  {
                    newQuestion.dept
                  }
                  )
                </h5>


                <div className="mb-3">

                  <label className="form-label small fw-bold text-muted text-uppercase mb-1">
                    Question Text
                  </label>

                  <input
                    type="text"
                    value={
                      newQuestion.text
                    }
                    onChange={e =>
                      setNewQuestion({
                        ...newQuestion,
                        text:
                          e.target.value
                      })
                    }
                    className="form-control"
                    placeholder="e.g. Pharmacy waiting experience..."
                    autoFocus
                  />

                </div>


                <div className="mb-3">

                  <label className="form-label small fw-bold text-muted text-uppercase mb-1">
                    Question Type Category
                  </label>

                  <select
                    className="form-select"
                    value={
                      newQuestion.type
                    }
                    onChange={e =>
                      setNewQuestion({
                        ...newQuestion,
                        type:
                          e.target.value
                      })
                    }
                  >

                    <option value="emoji-5">
                      5 Emojis Scale (Terrible to Excellent)
                    </option>

                    <option value="emoji-5-na">
                      5 Emojis Scale + N/A Option
                    </option>

                    <option value="select">
                      Yes / No / May be
                    </option>

                    <option value="emoji-3">
                      3 Emojis Scale
                    </option>

                  </select>

                </div>


                {/* Preview */}

                <div className="mb-4 p-3 bg-light rounded-3 border text-start">

                  <div className="d-flex justify-content-between align-items-center mb-2">

                    <span
                      className="small fw-bold text-muted text-uppercase"
                      style={{
                        fontSize:
                          '0.7rem'
                      }}
                    >
                      Live Preview
                    </span>

                    <span
                      className="badge bg-secondary-subtle text-secondary rounded-pill"
                      style={{
                        fontSize:
                          '0.65rem'
                      }}
                    >
                      Patient Form View
                    </span>

                  </div>


                  <div className="bg-white p-3 rounded border shadow-sm">

                    <label className="form-label text-muted small fw-bold mb-2">

                      {
                        newQuestion.text ||
                        'Sample Question Text?'
                      }

                      <span className="text-danger">
                        *
                      </span>

                    </label>


                    {newQuestion.type ===
                      'select' ? (

                      <div className="d-flex gap-2">

                        {[
                          'Yes',
                          'No',
                          'May be'
                        ].map(
                          opt => (

                            <button
                              key={opt}
                              type="button"
                              className="btn btn-sm btn-outline-primary bg-white flex-fill py-2 rounded-pill fw-medium"
                              style={{
                                pointerEvents:
                                  'none'
                              }}
                              disabled
                            >
                              {
                                opt
                              }
                            </button>

                          )
                        )}

                      </div>

                    ) : newQuestion.type ===
                      'emoji-3' ? (

                      <div
                        className="d-flex justify-content-between align-items-center bg-white p-2 rounded border"
                        style={{
                          height:
                            '42px'
                        }}
                      >

                        {[
                          {
                            text:
                              'Good',
                            emoji:
                              '😊'
                          },
                          {
                            text:
                              'Neutral',
                            emoji:
                              '😐'
                          },
                          {
                            text:
                              'Bad',
                            emoji:
                              '😞'
                          }
                        ].map(
                          opt => (

                            <div
                              key={
                                opt.text
                              }
                              className="flex-fill text-center d-flex align-items-center justify-content-center gap-1"
                              style={{
                                opacity:
                                  0.5
                              }}
                            >

                              <span
                                style={{
                                  fontSize:
                                    '1.3rem'
                                }}
                              >
                                {
                                  opt.emoji
                                }
                              </span>

                              <span
                                className="small fw-bold text-primary"
                                style={{
                                  fontSize:
                                    '0.75rem'
                                }}
                              >
                                {
                                  opt.text
                                }
                              </span>

                            </div>

                          )
                        )}

                      </div>

                    ) : (

                      <div className="d-flex justify-content-between align-items-center bg-white p-2 rounded border">

                        {EMOJI_SCALE.map(
                          item => (

                            <div
                              key={
                                item.value
                              }
                              className="emoji-option"
                              style={{
                                opacity:
                                  0.35
                              }}
                            >

                              <div
                                style={{
                                  fontSize:
                                    '1.4rem'
                                }}
                              >
                                {
                                  item.emoji
                                }
                              </div>

                            </div>

                          )
                        )}


                        {newQuestion.type ===
                          'emoji-5-na' && (

                            <div
                              className="d-flex align-items-center justify-content-center fw-bold rounded-circle border"
                              style={{
                                width:
                                  '32px',
                                height:
                                  '32px',
                                fontSize:
                                  '0.75rem',
                                opacity:
                                  0.35,
                                color:
                                  '#6c757d',
                                borderColor:
                                  '#cbd5e1'
                              }}
                            >
                              N/A
                            </div>

                          )}

                      </div>

                    )}

                  </div>

                </div>


                <div className="d-flex justify-content-end gap-2">

                  <button
                    className="btn btn-light rounded-pill px-4"
                    onClick={() =>
                      setModalState(
                        null
                      )
                    }
                  >
                    Cancel
                  </button>


                  <button
                    className="btn btn-primary rounded-pill px-4"
                    onClick={
                      saveQuestion
                    }
                  >
                    Add Question
                  </button>

                </div>

              </div>

            </div>

          </div>

        )}


      {/* =====================================================
          EDIT QUESTION MODAL
      ===================================================== */}

      {modalState ===
        'editQuestion' && (

          <div
            className="modal fade show d-block"
            tabIndex="-1"
          >

            <div className="modal-dialog modal-dialog-centered">

              <div className="modal-content shadow-lg p-4">

                <h5 className="fw-bold mb-3">

                  Edit Question (
                  {
                    editingQuestion.dept
                  }
                  )

                </h5>


                <div className="mb-3">

                  <label className="form-label small fw-bold text-muted text-uppercase mb-1">
                    Question Text
                  </label>

                  <input
                    type="text"
                    value={
                      editingQuestion.text
                    }
                    onChange={e =>
                      setEditingQuestion({
                        ...editingQuestion,
                        text:
                          e.target.value
                      })
                    }
                    className="form-control"
                    placeholder="e.g. Pharmacy waiting experience..."
                    autoFocus
                  />

                </div>


                <div className="mb-3">

                  <label className="form-label small fw-bold text-muted text-uppercase mb-1">
                    Question Type Category
                  </label>

                  <select
                    className="form-select"
                    value={
                      editingQuestion.type
                    }
                    onChange={e =>
                      setEditingQuestion({
                        ...editingQuestion,
                        type:
                          e.target.value
                      })
                    }
                  >

                    <option value="emoji-5">
                      5 Emojis Scale (Terrible to Excellent)
                    </option>

                    <option value="emoji-5-na">
                      5 Emojis Scale + N/A Option
                    </option>

                    <option value="select">
                      Yes / No / May be
                    </option>

                    <option value="emoji-3">
                      3 Emojis Scale
                    </option>

                  </select>

                </div>


                {/* Preview */}

                <div className="mb-4 p-3 bg-light rounded-3 border text-start">

                  <div className="d-flex justify-content-between align-items-center mb-2">

                    <span
                      className="small fw-bold text-muted text-uppercase"
                      style={{
                        fontSize:
                          '0.7rem'
                      }}
                    >
                      Live Preview
                    </span>

                    <span
                      className="badge bg-secondary-subtle text-secondary rounded-pill"
                      style={{
                        fontSize:
                          '0.65rem'
                      }}
                    >
                      Patient Form View
                    </span>

                  </div>


                  <div className="bg-white p-3 rounded border shadow-sm">

                    <label className="form-label text-muted small fw-bold mb-2">

                      {
                        editingQuestion.text ||
                        'Sample Question Text?'
                      }

                      <span className="text-danger">
                        *
                      </span>

                    </label>


                    {editingQuestion.type ===
                      'select' ? (

                      <div className="d-flex gap-2">

                        {[
                          'Yes',
                          'No',
                          'May be'
                        ].map(
                          opt => (

                            <button
                              key={opt}
                              type="button"
                              className="btn btn-sm btn-outline-primary bg-white flex-fill py-2 rounded-pill fw-medium"
                              style={{
                                pointerEvents:
                                  'none'
                              }}
                              disabled
                            >
                              {
                                opt
                              }
                            </button>

                          )
                        )}

                      </div>

                    ) : editingQuestion.type ===
                      'emoji-3' ? (

                      <div
                        className="d-flex justify-content-between align-items-center bg-white p-2 rounded border"
                        style={{
                          height:
                            '42px'
                        }}
                      >

                        {[
                          {
                            text:
                              'Good',
                            emoji:
                              '😊'
                          },
                          {
                            text:
                              'Neutral',
                            emoji:
                              '😐'
                          },
                          {
                            text:
                              'Bad',
                            emoji:
                              '😞'
                          }
                        ].map(
                          opt => (

                            <div
                              key={
                                opt.text
                              }
                              className="flex-fill text-center d-flex align-items-center justify-content-center gap-1"
                              style={{
                                opacity:
                                  0.5
                              }}
                            >

                              <span
                                style={{
                                  fontSize:
                                    '1.3rem'
                                }}
                              >
                                {
                                  opt.emoji
                                }
                              </span>

                              <span
                                className="small fw-bold text-primary"
                                style={{
                                  fontSize:
                                    '0.75rem'
                                }}
                              >
                                {
                                  opt.text
                                }
                              </span>

                            </div>

                          )
                        )}

                      </div>

                    ) : (

                      <div className="d-flex justify-content-between align-items-center bg-white p-2 rounded border">

                        {EMOJI_SCALE.map(
                          item => (

                            <div
                              key={
                                item.value
                              }
                              className="emoji-option"
                              style={{
                                opacity:
                                  0.35
                              }}
                            >

                              <div
                                style={{
                                  fontSize:
                                    '1.4rem'
                                }}
                              >
                                {
                                  item.emoji
                                }
                              </div>

                            </div>

                          )
                        )}


                        {editingQuestion.type ===
                          'emoji-5-na' && (

                            <div
                              className="d-flex align-items-center justify-content-center fw-bold rounded-circle border"
                              style={{
                                width:
                                  '32px',
                                height:
                                  '32px',
                                fontSize:
                                  '0.75rem',
                                opacity:
                                  0.35,
                                color:
                                  '#6c757d',
                                borderColor:
                                  '#cbd5e1'
                              }}
                            >
                              N/A
                            </div>

                          )}

                      </div>

                    )}

                  </div>

                </div>


                <div className="d-flex justify-content-end gap-2">

                  <button
                    className="btn btn-light rounded-pill px-4"
                    onClick={() =>
                      setModalState(
                        null
                      )
                    }
                  >
                    Cancel
                  </button>


                  <button
                    className="btn btn-primary rounded-pill px-4"
                    onClick={
                      updateSavedQuestion
                    }
                  >
                    Save Changes
                  </button>

                </div>

              </div>

            </div>

          </div>

        )}


      {/* =====================================================
          DELETE CONFIRMATION MODAL
      ===================================================== */}

      {modalState ===
        'confirm' && (

          <div
            className="modal fade show d-block"
            tabIndex="-1"
          >

            <div className="modal-dialog modal-dialog-centered modal-sm">

              <div className="modal-content shadow-lg text-center p-4">

                <i
                  className="bi bi-exclamation-triangle-fill text-danger mb-3"
                  style={{
                    fontSize:
                      '3rem'
                  }}
                ></i>


                <h5 className="fw-bold mb-2">
                  Confirm Action
                </h5>


                <p className="text-muted small mb-4">
                  {
                    confirmAction.msg
                  }
                </p>


                <div className="d-flex justify-content-center gap-2">

                  <button
                    className="btn btn-light rounded-pill px-3"
                    onClick={() =>
                      setModalState(
                        null
                      )
                    }
                  >
                    Cancel
                  </button>


                  <button
                    className="btn btn-danger rounded-pill px-4 fw-bold shadow-sm"
                    onClick={
                      confirmAction.onConfirm
                    }
                  >
                    Delete
                  </button>

                </div>

              </div>

            </div>

          </div>

        )}

    </div>
  );
}