import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  Checkbox,
  Col,
  ConfigProvider,
  DatePicker,
  Descriptions,
  Divider,
  Drawer,
  Empty,
  FloatButton,
  Form,
  Input,
  InputNumber,
  Layout,
  Menu,
  Modal,
  Popconfirm,
  Popover,
  Progress,
  Radio,
  Row,
  Select,
  Slider,
  Space,
  Spin,
  Statistic,
  Steps,
  Switch,
  Table,
  Tabs,
  Tag,
  Timeline,
  Tooltip,
  Tour,
  Typography,
  message
} from 'antd';
import {
  AlertOutlined,
  BellOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  CloseCircleOutlined,
  CompassOutlined,
  DashboardOutlined,
  DatabaseOutlined,
  DeleteOutlined,
  ExclamationCircleOutlined,
  ExperimentOutlined,
  InfoCircleOutlined,
  MedicineBoxOutlined,
  PlusOutlined,
  ReloadOutlined,
  RobotOutlined,
  SearchOutlined,
  TeamOutlined,
  UserAddOutlined,
  UserOutlined
} from '@ant-design/icons';
import {
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip as ChartTooltip
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import { api } from './api.js';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, ChartTooltip, Legend);

const { Header, Sider, Content } = Layout;
const { Title, Text, Paragraph } = Typography;

const REFRESH_INTERVAL_MS = 30000;

const ASSESSMENT_CHECKBOXES = [
  { key: 'woundRedness', label: 'Wound redness' },
  { key: 'woundDischarge', label: 'Wound discharge' },
  { key: 'woundWarmth', label: 'Wound warmth' },
  { key: 'calfPain', label: 'Calf pain' },
  { key: 'unilateralLegSwelling', label: 'Unilateral leg swelling' },
  { key: 'breathlessness', label: 'Breathlessness' },
  { key: 'chestPain', label: 'Chest pain' },
  { key: 'abdominalPain', label: 'Abdominal pain' },
  { key: 'abdominalDistension', label: 'Abdominal distension' }
];

const ALERT_CATEGORY_LABELS = {
  RESPIRATORY_CARDIOPULMONARY: 'Pulmonary Embolism (PE) / Cardiopulmonary',
  SURGICAL_SITE: 'Surgical Site Infection (SSI)',
  UNILATERAL_LEG: 'Deep Vein Thrombosis (DVT)',
  ABDOMINAL_WARNING: 'Anastomotic Leak / Abdominal',
  ABNORMAL_OBSERVATION: 'Abnormal Vital-Sign Observation'
};

const DEFAULT_OBS_VALUES = {
  recordedBy: 'Demo Nurse',
  temperature: 37.0,
  heartRate: 80,
  respiratoryRate: 16,
  systolicBP: 122,
  diastolicBP: 78,
  spo2: 98,
  painScore: 2,
  bowelStatus: 'Passing',
  notes: '',
  woundRedness: false,
  woundDischarge: false,
  woundWarmth: false,
  calfPain: false,
  unilateralLegSwelling: false,
  breathlessness: false,
  chestPain: false,
  abdominalPain: false,
  abdominalDistension: false
};

const ML_LABEL_META = {
  Good: { color: 'green', badge: 'success', progressColor: '#52c41a', tier: 'Low Risk' },
  'Need Attention': {
    color: 'blue',
    badge: 'processing',
    progressColor: '#1677ff',
    tier: 'Medium Risk'
  },
  Bad: { color: 'gold', badge: 'warning', progressColor: '#faad14', tier: 'Medium–High Risk' },
  Severe: { color: 'red', badge: 'error', progressColor: '#ff4d4f', tier: 'High Risk' }
};

function formatDateTime(value) {
  if (!value) return 'Not recorded';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Invalid date';
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function formatDateOnly(value) {
  if (!value) return 'Not recorded';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Invalid date';
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit'
  });
}

function ReviewStatusTag({ status }) {
  const normalized = status || 'No data';
  switch (normalized) {
    case 'High':
    case 'Critical':
      return (
        <Tag color="red" icon={<CloseCircleOutlined />}>
          High Risk
        </Tag>
      );
    case 'Medium':
    case 'Review':
      return (
        <Tag color="gold" icon={<ExclamationCircleOutlined />}>
          Medium Risk
        </Tag>
      );
    case 'Low':
    case 'Routine':
      return (
        <Tag color="green" icon={<CheckCircleOutlined />}>
          Low Risk
        </Tag>
      );
    default:
      return (
        <Tag icon={<InfoCircleOutlined />}>
          No data
        </Tag>
      );
  }
}

function LiveWardMonitors({ patients }) {
  const monitoredPatients = useMemo(
    () => patients.filter((p) => p.latestObservation),
    [patients]
  );

  const [selectedCode, setSelectedCode] = useState('');
  const [liveEnabled, setLiveEnabled] = useState(true);
  const [series, setSeries] = useState([]);

  const activePatient = useMemo(() => {
    if (monitoredPatients.length === 0) return null;
    return (
      monitoredPatients.find((p) => p.patientCode === selectedCode) || monitoredPatients[0]
    );
  }, [monitoredPatients, selectedCode]);

  useEffect(() => {
    if (!activePatient?.latestObservation) {
      setSeries([]);
      return;
    }
    const base = activePatient.latestObservation;
    const now = Date.now();
    const initial = [];
    for (let i = 7; i >= 0; i -= 1) {
      const t = new Date(now - i * 2500);
      initial.push({
        time: t.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        spo2: Math.min(100, Math.max(75, Math.round(Number(base.spo2) + (Math.random() - 0.5) * 2))),
        hr: Math.min(190, Math.max(40, Math.round(Number(base.heartRate) + (Math.random() - 0.5) * 4))),
        sbp: Math.min(220, Math.max(70, Math.round(Number(base.systolicBP) + (Math.random() - 0.5) * 4))),
        dbp: Math.min(130, Math.max(40, Math.round(Number(base.diastolicBP) + (Math.random() - 0.5) * 3)))
      });
    }
    setSeries(initial);
  }, [activePatient?.patientCode, activePatient?.latestObservation?._id]);

  useEffect(() => {
    if (!liveEnabled || !activePatient?.latestObservation) return undefined;
    const base = activePatient.latestObservation;
    const timer = setInterval(() => {
      setSeries((prev) => {
        const last = prev[prev.length - 1] || {
          spo2: Number(base.spo2),
          hr: Number(base.heartRate),
          sbp: Number(base.systolicBP),
          dbp: Number(base.diastolicBP)
        };
        const nextPoint = {
          time: new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
          }),
          spo2: Math.min(
            100,
            Math.max(
              75,
              Math.round((last.spo2 * 0.6 + Number(base.spo2) * 0.4) + (Math.random() - 0.5) * 2)
            )
          ),
          hr: Math.min(
            190,
            Math.max(
              40,
              Math.round((last.hr * 0.6 + Number(base.heartRate) * 0.4) + (Math.random() - 0.5) * 4)
            )
          ),
          sbp: Math.min(
            220,
            Math.max(
              70,
              Math.round((last.sbp * 0.6 + Number(base.systolicBP) * 0.4) + (Math.random() - 0.5) * 5)
            )
          ),
          dbp: Math.min(
            130,
            Math.max(
              40,
              Math.round((last.dbp * 0.6 + Number(base.diastolicBP) * 0.4) + (Math.random() - 0.5) * 3)
            )
          )
        };
        return [...prev.slice(-11), nextPoint];
      });
    }, 2500);
    return () => clearInterval(timer);
  }, [liveEnabled, activePatient]);

  if (!activePatient) {
    return null;
  }

  const latest = series[series.length - 1] || {
    spo2: activePatient.latestObservation.spo2,
    hr: activePatient.latestObservation.heartRate,
    sbp: activePatient.latestObservation.systolicBP,
    dbp: activePatient.latestObservation.diastolicBP
  };
  const mapEstimate = Math.round((latest.sbp + 2 * latest.dbp) / 3);

  const oxData = {
    labels: series.map((p) => p.time),
    datasets: [
      {
        label: 'SpO₂ (%)',
        data: series.map((p) => p.spo2),
        borderColor: '#1677ff',
        backgroundColor: 'rgba(22, 119, 255, 0.15)',
        tension: 0.3
      },
      {
        label: 'Heart Rate (bpm)',
        data: series.map((p) => p.hr),
        borderColor: '#ff4d4f',
        backgroundColor: 'rgba(255, 77, 79, 0.15)',
        tension: 0.3
      }
    ]
  };

  const bpData = {
    labels: series.map((p) => p.time),
    datasets: [
      {
        label: 'Systolic BP (mmHg)',
        data: series.map((p) => p.sbp),
        borderColor: '#faad14',
        backgroundColor: 'rgba(250, 173, 20, 0.15)',
        tension: 0.3
      },
      {
        label: 'Diastolic BP (mmHg)',
        data: series.map((p) => p.dbp),
        borderColor: '#52c41a',
        backgroundColor: 'rgba(82, 196, 26, 0.15)',
        tension: 0.3
      }
    ]
  };

  const chartOpts = {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 250 },
    plugins: { legend: { position: 'bottom' } },
    scales: {
      x: { ticks: { maxRotation: 0, autoSkip: true, maxTicksLimit: 6, font: { size: 10 } } }
    }
  };

  return (
    <Card
      size="small"
      title={
        <Space>
          <Badge status={liveEnabled ? 'processing' : 'default'} />
          <span>Live Bedside Monitors (Simulated Telemetry — Demo Only)</span>
        </Space>
      }
      extra={
        <Space wrap>
          <Select
            size="small"
            value={activePatient.patientCode}
            onChange={setSelectedCode}
            style={{ width: 220 }}
            options={monitoredPatients.map((p) => ({
              value: p.patientCode,
              label: `${p.name} (${p.ward} / ${p.bed})`
            }))}
          />
          <Space size={6}>
            <Text type="secondary" style={{ fontSize: 12 }}>
              Live Stream
            </Text>
            <Switch size="small" checked={liveEnabled} onChange={setLiveEnabled} />
          </Space>
        </Space>
      }
    >
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card
            size="small"
            title="Pulse Oximeter (SpO₂ &amp; HR)"
            extra={
              <Space>
                <Tag color={latest.spo2 < 92 ? 'red' : latest.spo2 < 95 ? 'gold' : 'blue'}>
                  SpO₂: {latest.spo2}%
                </Tag>
                <Tag color={latest.hr > 110 || latest.hr < 50 ? 'red' : 'default'}>
                  HR: {latest.hr} bpm
                </Tag>
              </Space>
            }
          >
            <div style={{ height: 210 }}>
              <Line data={oxData} options={chartOpts} />
            </div>
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card
            size="small"
            title="Blood Pressure Monitor (NIBP)"
            extra={
              <Space>
                <Tag color={latest.sbp < 90 || latest.sbp > 180 ? 'red' : 'gold'}>
                  BP: {latest.sbp}/{latest.dbp} mmHg
                </Tag>
                <Tag color="green">MAP: {mapEstimate} mmHg</Tag>
              </Space>
            }
          >
            <div style={{ height: 210 }}>
              <Line data={bpData} options={chartOpts} />
            </div>
          </Card>
        </Col>
      </Row>
    </Card>
  );
}

function VitalTrendsChart({ observations }) {
  if (!observations || observations.length === 0) return null;
  const chronological = [...observations].reverse();
  const labels = chronological.map((o) => formatDateTime(o.recordedAt));

  const data = {
    labels,
    datasets: [
      {
        label: 'Temp (°C)',
        data: chronological.map((o) => Number(o.temperature)),
        borderColor: '#faad14',
        backgroundColor: '#faad14',
        tension: 0.25
      },
      {
        label: 'Heart Rate (bpm)',
        data: chronological.map((o) => Number(o.heartRate)),
        borderColor: '#ff4d4f',
        backgroundColor: '#ff4d4f',
        tension: 0.25
      },
      {
        label: 'SpO₂ (%)',
        data: chronological.map((o) => Number(o.spo2)),
        borderColor: '#1677ff',
        backgroundColor: '#1677ff',
        tension: 0.25
      }
    ]
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'bottom' }
    },
    scales: {
      x: { ticks: { maxRotation: 25, font: { size: 10 } } }
    }
  };

  return (
    <Card size="small" title="Vital Trends (Chart.js)" style={{ marginBottom: 14 }}>
      <div style={{ height: 210 }}>
        <Line data={data} options={options} />
      </div>
    </Card>
  );
}

export default function App() {
  const [messageApi, contextHolder] = message.useMessage();
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [error, setError] = useState('');

  const [activeTab, setActiveTab] = useState('ward');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [wardFilter, setWardFilter] = useState('ALL');
  const [showAcknowledged, setShowAcknowledged] = useState(true);
  const [alertSeverityFilter, setAlertSeverityFilter] = useState('ALL');

  const [selectedPatientId, setSelectedPatientId] = useState(null);
  const [patientDetail, setPatientDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');

  const [drawerPrediction, setDrawerPrediction] = useState(null);
  const [drawerPredictLoading, setDrawerPredictLoading] = useState(false);

  const [obsModalOpen, setObsModalOpen] = useState(false);
  const [submittingObs, setSubmittingObs] = useState(false);
  const [obsForm] = Form.useForm();

  const [admitModalOpen, setAdmitModalOpen] = useState(false);
  const [submittingAdmit, setSubmittingAdmit] = useState(false);
  const [admitForm] = Form.useForm();

  const [mlResult, setMlResult] = useState(null);
  const [mlLoading, setMlLoading] = useState(false);
  const [mlForm] = Form.useForm();

  const [ackTargetId, setAckTargetId] = useState(null);
  const [ackName, setAckName] = useState('Demo Nurse');
  const [ackNote, setAckNote] = useState('');
  const [ackError, setAckError] = useState('');
  const [submittingAck, setSubmittingAck] = useState(false);

  const [tourOpen, setTourOpen] = useState(false);
  const refSimulate = useRef(null);
  const refMetrics = useRef(null);
  const refTable = useRef(null);
  const refTabs = useRef(null);

  const loadDashboard = useCallback(async ({ silent = false } = {}) => {
    if (silent) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    try {
      const data = await api.dashboard();
      setDashboard(data);
      setError('');
    } catch (err) {
      setError(err.message || 'Unable to load dashboard data.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const loadPatientDetail = useCallback(async (patientId) => {
    setSelectedPatientId(patientId);
    setDetailLoading(true);
    setDetailError('');
    setDrawerPrediction(null);
    try {
      const data = await api.patient(patientId);
      setPatientDetail(data);
    } catch (err) {
      setDetailError(err.message || 'Unable to load patient details.');
      setPatientDetail(null);
    } finally {
      setDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    if (!autoRefresh) return undefined;
    const timer = setInterval(() => {
      loadDashboard({ silent: true });
    }, REFRESH_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [autoRefresh, loadDashboard]);

  const wardOptions = useMemo(() => {
    const wards = Array.from(new Set((dashboard?.patients || []).map((p) => p.ward))).sort();
    return [{ label: 'All Wards', value: 'ALL' }, ...wards.map((w) => ({ label: w, value: w }))];
  }, [dashboard]);

  const filteredPatients = useMemo(() => {
    const rows = dashboard?.patients || [];
    const q = searchQuery.trim().toLowerCase();
    return rows.filter((p) => {
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.patientCode.toLowerCase().includes(q) ||
        p.ward.toLowerCase().includes(q);
      const status = p.riskSummary?.reviewStatus || 'No data';
      const matchesStatus = statusFilter === 'ALL' || status === statusFilter;
      const matchesWard = wardFilter === 'ALL' || p.ward === wardFilter;
      return matchesSearch && matchesStatus && matchesWard;
    });
  }, [dashboard, searchQuery, statusFilter, wardFilter]);

  const filteredAlerts = useMemo(() => {
    const list = dashboard?.alerts || [];
    return list.filter((a) => {
      if (!showAcknowledged && a.status === 'acknowledged') return false;
      if (alertSeverityFilter !== 'ALL' && a.severity !== alertSeverityFilter) return false;
      return true;
    });
  }, [dashboard, showAcknowledged, alertSeverityFilter]);

  const handleSimulateMockData = async () => {
    if (simulating) return;
    setSimulating(true);
    try {
      const result = await api.simulate();
      const statusText = result.riskSummary?.reviewStatus || 'Updated';
      messageApi.success(
        `Simulated "${result.scenarioLabel}" for ${result.patient.name} (${statusText})`
      );
      await loadDashboard({ silent: true });
      if (selectedPatientId && selectedPatientId === result.patient._id) {
        await loadPatientDetail(selectedPatientId);
      }
    } catch (err) {
      messageApi.error(err.message || 'Failed to simulate mock data.');
    } finally {
      setSimulating(false);
    }
  };

  const handleResetDemo = async () => {
    if (resetting) return;
    setResetting(true);
    try {
      const data = await api.resetDemo();
      setDashboard(data);
      setSelectedPatientId(null);
      setPatientDetail(null);
      messageApi.info('Ward reset to initial fictional demonstration records.');
    } catch (err) {
      messageApi.error(err.message || 'Failed to reset demo data.');
    } finally {
      setResetting(false);
    }
  };

  const handleRunDrawerPrediction = async (patientId) => {
    setDrawerPredictLoading(true);
    try {
      const result = await api.predict({ patientId });
      setDrawerPrediction(result);
    } catch (err) {
      messageApi.error(err.message || 'Python prediction failed.');
    } finally {
      setDrawerPredictLoading(false);
    }
  };

  const handleRunPlaygroundPrediction = async (values) => {
    setMlLoading(true);
    try {
      const result = await api.predict({ observation: values });
      setMlResult(result);
    } catch (err) {
      messageApi.error(err.message || 'Python prediction failed.');
    } finally {
      setMlLoading(false);
    }
  };

  const handleObservationSubmit = async (values) => {
    if (submittingObs || !selectedPatientId) return;
    setSubmittingObs(true);
    try {
      const payload = {
        recordedBy: values.recordedBy.trim(),
        temperature: Number(values.temperature),
        heartRate: Number(values.heartRate),
        respiratoryRate: Number(values.respiratoryRate),
        systolicBP: Number(values.systolicBP),
        diastolicBP: Number(values.diastolicBP),
        spo2: Number(values.spo2),
        painScore: Number(values.painScore),
        woundRedness: Boolean(values.woundRedness),
        woundDischarge: Boolean(values.woundDischarge),
        woundWarmth: Boolean(values.woundWarmth),
        calfPain: Boolean(values.calfPain),
        unilateralLegSwelling: Boolean(values.unilateralLegSwelling),
        breathlessness: Boolean(values.breathlessness),
        chestPain: Boolean(values.chestPain),
        abdominalPain: Boolean(values.abdominalPain),
        abdominalDistension: Boolean(values.abdominalDistension),
        bowelStatus: values.bowelStatus,
        notes: (values.notes || '').trim()
      };

      const res = await api.addObservation(selectedPatientId, payload);
      setObsModalOpen(false);
      messageApi.success(
        res.alerts?.length
          ? `Observation saved — ${res.alerts.length} demo flag(s) generated`
          : 'Observation saved'
      );
      await Promise.all([loadDashboard({ silent: true }), loadPatientDetail(selectedPatientId)]);
    } catch (err) {
      messageApi.error(err.message || 'Failed to save observation.');
    } finally {
      setSubmittingObs(false);
    }
  };

  const handleAdmitSubmit = async (values) => {
    if (submittingAdmit) return;
    setSubmittingAdmit(true);
    try {
      const payload = {
        patientCode: values.patientCode.trim(),
        name: values.name.trim(),
        age: Number(values.age),
        sex: values.sex,
        ward: values.ward.trim(),
        bed: values.bed.trim(),
        procedure: values.procedure.trim(),
        surgeon: values.surgeon.trim(),
        postOpDay: Number(values.postOpDay ?? 0),
        surgeryDate: values.surgeryDate ? values.surgeryDate.toISOString() : new Date().toISOString(),
        allergies: values.allergies || '',
        history: values.history || ''
      };
      const res = await api.createPatient(payload);
      setAdmitModalOpen(false);
      admitForm.resetFields();
      messageApi.success(`Admitted ${res.patient.name} (${res.patient.patientCode})`);
      await loadDashboard({ silent: true });
    } catch (err) {
      messageApi.error(err.message || 'Failed to admit patient.');
    } finally {
      setSubmittingAdmit(false);
    }
  };

  const handleAcknowledgeSubmit = async (e, alertId) => {
    e.preventDefault();
    if (submittingAck) return;
    if (!ackName.trim()) {
      setAckError('Staff name/label is required.');
      return;
    }

    setAckError('');
    setSubmittingAck(true);
    try {
      await api.acknowledge(alertId, {
        acknowledgedBy: ackName.trim(),
        actionNote: ackNote.trim()
      });
      setAckTargetId(null);
      setAckNote('');
      messageApi.success('Alert marked as acknowledged in prototype.');
      await loadDashboard({ silent: true });
    } catch (err) {
      setAckError(err.message || 'Failed to acknowledge alert.');
    } finally {
      setSubmittingAck(false);
    }
  };

  const summary = dashboard?.summary || {
    totalPatients: 0,
    criticalFlags: 0,
    reviewNeeded: 0,
    openAlerts: 0
  };
  const patients = dashboard?.patients || [];
  const alerts = dashboard?.alerts || [];
  const isMongo = dashboard?.mode === 'mongodb';
  const modeLabel = isMongo ? 'MongoDB' : 'Mock Memory';

  const lowCount = patients.filter((p) => p.riskSummary?.riskLevel === 'Low').length;
  const mediumCount = patients.filter((p) => p.riskSummary?.riskLevel === 'Medium').length;
  const highCount = patients.filter((p) => p.riskSummary?.riskLevel === 'High').length;
  const lowPct = patients.length ? Math.round((lowCount / patients.length) * 100) : 0;
  const mediumPct = patients.length ? Math.round((mediumCount / patients.length) * 100) : 0;
  const highPct = patients.length ? Math.round((highCount / patients.length) * 100) : 0;
  const ackedCount = alerts.filter((a) => a.status === 'acknowledged').length;
  const alertResolutionPct = alerts.length ? Math.round((ackedCount / alerts.length) * 100) : 100;

  const patientColumns = [
    {
      title: 'Patient',
      key: 'patient',
      render: (_, record) => (
        <Space>
          <Avatar
            style={{
              backgroundColor:
                record.riskSummary?.riskLevel === 'High'
                  ? '#ff4d4f'
                  : record.riskSummary?.riskLevel === 'Medium'
                    ? '#faad14'
                    : '#1677ff'
            }}
            icon={<UserOutlined />}
          />
          <div>
            <div style={{ fontWeight: 600 }}>{record.name}</div>
            <Text type="secondary" style={{ fontSize: 12 }}>
              {record.patientCode}
            </Text>
          </div>
        </Space>
      )
    },
    {
      title: 'Ward / Bed',
      key: 'ward',
      render: (_, record) => (
        <div>
          <Tag color="blue">{record.ward}</Tag>
          <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>Bed {record.bed}</div>
        </div>
      )
    },
    {
      title: 'Procedure & Surgeon',
      key: 'procedure',
      render: (_, record) => (
        <div>
          <div style={{ fontWeight: 500 }}>{record.procedure}</div>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {record.surgeon}
          </Text>
        </div>
      )
    },
    {
      title: 'Post-Op Day',
      dataIndex: 'postOpDay',
      key: 'postOpDay',
      render: (day) => <Tag>Day {day}</Tag>
    },
    {
      title: 'Latest Vitals (Temp / HR / SpO₂)',
      key: 'vitals',
      render: (_, record) => {
        const obs = record.latestObservation;
        if (!obs) {
          return <Badge status="default" text="No observation recorded" />;
        }
        return (
          <Popover
            title="Latest Observation Summary"
            content={
              <Space direction="vertical" size={2}>
                <Text>BP: {obs.systolicBP}/{obs.diastolicBP} mmHg</Text>
                <Text>RR: {obs.respiratoryRate} breaths/min</Text>
                <Text>Pain: {obs.painScore}/10</Text>
                <Text>Bowel: {obs.bowelStatus}</Text>
                <Text type="secondary" style={{ fontSize: 12 }}>
                  Recorded: {formatDateTime(obs.recordedAt)}
                </Text>
              </Space>
            }
          >
            <Space size={6} className="vitals-tabular" style={{ cursor: 'help' }}>
              <span>{Number(obs.temperature).toFixed(1)} °C</span>
              <Text type="secondary">•</Text>
              <span>{obs.heartRate} bpm</span>
              <Text type="secondary">•</Text>
              <span>{obs.spo2}%</span>
            </Space>
          </Popover>
        );
      }
    },
    {
      title: 'Risk Classification',
      key: 'status',
      render: (_, record) => (
        <Space direction="vertical" size={2}>
          <ReviewStatusTag status={record.riskSummary?.riskLevel || record.riskSummary?.reviewStatus} />
          {record.riskSummary?.dataQualityWarnings?.length > 0 && (
            <Tooltip title={record.riskSummary.dataQualityWarnings.join('; ')}>
              <Tag color="orange" style={{ fontSize: 11 }}>
                Data quality warning
              </Tag>
            </Tooltip>
          )}
        </Space>
      )
    },
    {
      title: 'Action',
      key: 'action',
      render: (_, record) => (
        <Button
          type="primary"
          ghost
          size="small"
          onClick={(e) => {
            e.stopPropagation();
            loadPatientDetail(record._id);
          }}
        >
          Open Details
        </Button>
      )
    }
  ];

  const menuItems = [
    { key: 'ward', icon: <DashboardOutlined />, label: 'Ward Overview' },
    {
      key: 'alerts',
      icon: <BellOutlined />,
      label: (
        <Space size={8}>
          <span>Alert Centre</span>
          {summary.openAlerts > 0 && <Badge count={summary.openAlerts} size="small" />}
        </Space>
      )
    },
    { key: 'ml', icon: <RobotOutlined />, label: 'Python ML Predictor' }
  ];

  const tourSteps = [
    {
      title: 'Simulate Mock Data',
      description:
        'Click here to generate a realistic post-operative observation and evaluate both rule-based flags and database updates.',
      target: () => refSimulate.current
    },
    {
      title: 'Ward Metrics & Progress Gauges',
      description:
        'Monitor ward capacity, urgent flags, patients needing review, and alert acknowledgement progress.',
      target: () => refMetrics.current
    },
    {
      title: 'Switch Between Ward, Alerts & Python ML',
      description:
        'Use Ant Design Tabs to manage patients, acknowledge alerts, or test the Python scikit-learn prediction models.',
      target: () => refTabs.current
    },
    {
      title: 'Patient Monitoring Table',
      description:
        'Filter by ward or status, hover vitals for quick details, or click any row to open the Patient Detail Drawer.',
      target: () => refTable.current
    }
  ];

  const renderMlPredictionCard = (prediction) => {
    if (!prediction) return null;
    const meta = ML_LABEL_META[prediction.predictedLabel] || ML_LABEL_META['Need Attention'];

    return (
      <Card size="small" style={{ marginTop: 12 }}>
        <Space direction="vertical" size={12} style={{ width: '100%' }}>
          <Alert
            type="info"
            showIcon
            message="Educational Python ML Output (Synthetic Data Only)"
            description={prediction.disclaimer}
          />

          <Row gutter={16} align="middle">
            <Col xs={24} sm={10} style={{ textAlign: 'center' }}>
              <Progress
                type="circle"
                percent={Math.round(prediction.confidence)}
                strokeColor={meta.progressColor}
                format={(p) => `${p}%`}
              />
              <div style={{ marginTop: 8 }}>
                <Tag color={meta.color} style={{ fontSize: 14, padding: '4px 12px' }}>
                  {prediction.predictedLabel}
                </Tag>
              </div>
              <Text type="secondary" style={{ fontSize: 12 }}>
                Random Forest Primary Prediction
              </Text>
            </Col>

            <Col xs={24} sm={14}>
              <Text strong>Class Probability Breakdown</Text>
              {['Good', 'Need Attention', 'Bad', 'Severe'].map((cls) => {
                const pct = prediction.probabilities?.[cls] ?? 0;
                const clsMeta = ML_LABEL_META[cls];
                return (
                  <div key={cls} style={{ marginTop: 6 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                      <span>{cls}</span>
                      <span>{pct}%</span>
                    </div>
                    <Progress
                      percent={pct}
                      showInfo={false}
                      size="small"
                      strokeColor={clsMeta.progressColor}
                    />
                  </div>
                );
              })}
            </Col>
          </Row>

          <Divider style={{ margin: '4px 0' }} />

          <div>
            <Text strong>Model Comparison (3 Python scikit-learn Classifiers)</Text>
            <Row gutter={[8, 8]} style={{ marginTop: 8 }}>
              {Object.entries(prediction.modelComparison || {}).map(([name, info]) => {
                const m = ML_LABEL_META[info.label] || ML_LABEL_META['Need Attention'];
                return (
                  <Col xs={24} sm={8} key={name}>
                    <Card size="small">
                      <Text strong style={{ fontSize: 12 }}>
                        {name}
                      </Text>
                      <div style={{ marginTop: 4 }}>
                        <Tag color={m.color}>{info.label}</Tag>
                        <Text type="secondary" style={{ fontSize: 12 }}>
                          {info.confidence}%
                        </Text>
                      </div>
                      <Text type="secondary" style={{ fontSize: 11 }}>
                        Synthetic test acc: {Math.round(info.accuracyOnSyntheticTest * 100)}%
                      </Text>
                    </Card>
                  </Col>
                );
              })}
            </Row>
          </div>

          <div>
            <Text strong>Top Contributing Factors: </Text>
            <Space wrap style={{ marginTop: 4 }}>
              {(prediction.topFactors || []).map((f) => (
                <Tag key={f} color="blue">
                  {f}
                </Tag>
              ))}
            </Space>
          </div>
        </Space>
      </Card>
    );
  };

  return (
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: '#1677ff',
          borderRadius: 6,
          colorBgLayout: '#f5f5f5',
          colorBgContainer: '#ffffff'
        }
      }}
    >
      {contextHolder}
      <Layout className="sw-layout">
        <Sider width={240} breakpoint="lg" collapsedWidth={0} theme="light" className="sw-sider">
          <div className="sw-brand">
            <div className="sw-brand-icon" aria-hidden="true">
              <MedicineBoxOutlined />
            </div>
            <div>
              <div className="sw-brand-title">POSTGUARD AI</div>
              <div className="sw-brand-sub">TX-HLT-03 • The Unprescribed</div>
            </div>
          </div>

          <Menu
            mode="inline"
            selectedKeys={[activeTab]}
            items={menuItems}
            onClick={({ key }) => setActiveTab(key)}
            className="sw-menu"
          />

          <div className="sw-sider-footer">
            <Space direction="vertical" size={8} style={{ width: '100%' }}>
              <Badge
                status={isMongo ? 'success' : 'processing'}
                text={
                  <Text strong style={{ fontSize: 12 }}>
                    <DatabaseOutlined /> {modeLabel}
                  </Text>
                }
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text type="secondary" style={{ fontSize: 12 }}>
                  Auto-refresh (30s)
                </Text>
                <Switch size="small" checked={autoRefresh} onChange={setAutoRefresh} />
              </div>
              <Paragraph type="secondary" style={{ fontSize: 11, marginBottom: 0 }}>
                Non-clinical educational prototype. Fictional data only.
              </Paragraph>
            </Space>
          </div>
        </Sider>

        <Layout>
          <Header className="sw-header">
            <div>
              <Title level={4} style={{ margin: 0 }}>
                POSTGUARD AI — Surgical Ward Monitoring
              </Title>
              <Text type="secondary" style={{ fontSize: 12 }}>
                From Routine Monitoring to Intelligent Prevention • Spot the Sign, Save the Time.
              </Text>
            </div>

            <Space wrap>
              <Tag color={isMongo ? 'green' : 'blue'}>
                Simulation Only • {modeLabel}
              </Tag>
              <Button
                ref={refSimulate}
                type="primary"
                icon={<ExperimentOutlined />}
                onClick={handleSimulateMockData}
                loading={simulating}
              >
                Simulate Mock Data
              </Button>
              <Button
                icon={<UserAddOutlined />}
                onClick={() => setAdmitModalOpen(true)}
              >
                Admit Patient
              </Button>
              <Popconfirm
                title="Reset ward demo data?"
                description="This restores the initial 6 fictional patients and clears added observations."
                onConfirm={handleResetDemo}
                okText="Reset"
                cancelText="Cancel"
              >
                <Button danger icon={<DeleteOutlined />} loading={resetting}>
                  Reset Demo
                </Button>
              </Popconfirm>
              <Tooltip title="Start guided UI tour">
                <Button icon={<CompassOutlined />} onClick={() => setTourOpen(true)}>
                  Tour
                </Button>
              </Tooltip>
              <Button
                icon={<ReloadOutlined />}
                onClick={() => loadDashboard({ silent: true })}
                loading={refreshing}
                disabled={loading}
              >
                Refresh
              </Button>
            </Space>
          </Header>

          <Content className="sw-content">
            <Alert
              type="warning"
              showIcon
              icon={<AlertOutlined />}
              message="Non-clinical prototype — Emergency escalation reminder"
              description="All records are fictional and rules/models are illustrative only. Critical symptoms (chest pain, severe breathlessness, or acute deterioration) require immediate use of the hospital emergency response pathway."
              style={{ marginBottom: 16 }}
            />

            {error && (
              <Alert type="error" showIcon message={error} style={{ marginBottom: 16 }} />
            )}

            {loading ? (
              <Card>
                <div style={{ textAlign: 'center', padding: '48px 0' }}>
                  <Spin size="large" tip="Loading ward monitoring data..." />
                </div>
              </Card>
            ) : (
              <Space direction="vertical" size={16} style={{ width: '100%' }}>
                <Card size="small">
                  <Steps
                    size="small"
                    current={summary.openAlerts > 0 ? 2 : 3}
                    items={[
                      { title: 'Ward Admitted', description: `${summary.totalPatients} patients` },
                      { title: 'Observations Logged', description: 'Vitals & symptoms' },
                      {
                        title: 'Rules & ML Evaluated',
                        description: `${summary.reviewNeeded} needing review`
                      },
                      {
                        title: 'Alerts Reviewed',
                        description: `${ackedCount}/${alerts.length} acknowledged`
                      }
                    ]}
                  />
                </Card>

                <div ref={refMetrics}>
                  <Row gutter={[16, 16]}>
                    <Col xs={24} sm={12} lg={6}>
                      <Card size="small">
                        <Statistic title="Patients in Ward" value={summary.totalPatients} />
                        <Progress percent={100} showInfo={false} size="small" />
                      </Card>
                    </Col>
                    <Col xs={24} sm={12} lg={6}>
                      <Card size="small">
                        <Statistic
                          title="High Risk Patients"
                          value={highCount}
                          valueStyle={{ color: highCount > 0 ? '#ff4d4f' : undefined }}
                        />
                        <Progress
                          percent={highPct}
                          status={highCount > 0 ? 'exception' : 'normal'}
                          size="small"
                        />
                      </Card>
                    </Col>
                    <Col xs={24} sm={12} lg={6}>
                      <Card size="small">
                        <Statistic
                          title="Medium Risk Patients"
                          value={mediumCount}
                          valueStyle={{ color: mediumCount > 0 ? '#faad14' : undefined }}
                        />
                        <Progress percent={mediumPct} strokeColor="#faad14" size="small" />
                      </Card>
                    </Col>
                    <Col xs={24} sm={12} lg={6}>
                      <Card size="small">
                        <Statistic title="Open Alerts" value={summary.openAlerts} />
                        <Progress
                          percent={alertResolutionPct}
                          status={alertResolutionPct === 100 ? 'success' : 'active'}
                          size="small"
                        />
                      </Card>
                    </Col>
                  </Row>
                </div>

                <div ref={refTabs}>
                  <Tabs
                    activeKey={activeTab}
                    onChange={setActiveTab}
                    type="card"
                    items={[
                      {
                        key: 'ward',
                        label: (
                          <span>
                            <TeamOutlined /> Ward Overview &amp; Patients
                          </span>
                        ),
                        children: (
                          <Space direction="vertical" size={16} style={{ width: '100%' }}>
                            <Card size="small" title="Ward Risk Distribution (Low / Medium / High)">
                              <Row gutter={16} align="middle" justify="space-around">
                                <Col xs={12} sm={6} style={{ textAlign: 'center' }}>
                                  <Progress type="circle" size={76} percent={lowPct} strokeColor="#52c41a" />
                                  <div style={{ marginTop: 6 }}>
                                    <Badge status="success" text="Low Risk" />
                                  </div>
                                </Col>
                                <Col xs={12} sm={6} style={{ textAlign: 'center' }}>
                                  <Progress type="circle" size={76} percent={mediumPct} strokeColor="#faad14" />
                                  <div style={{ marginTop: 6 }}>
                                    <Badge status="warning" text="Medium Risk" />
                                  </div>
                                </Col>
                                <Col xs={12} sm={6} style={{ textAlign: 'center' }}>
                                  <Progress type="circle" size={76} percent={highPct} status="exception" />
                                  <div style={{ marginTop: 6 }}>
                                    <Badge status="error" text="High Risk" />
                                  </div>
                                </Col>
                                <Col xs={12} sm={6} style={{ textAlign: 'center' }}>
                                  <Progress type="circle" size={76} percent={alertResolutionPct} />
                                  <div style={{ marginTop: 6 }}>
                                    <Badge status="processing" text="Alerts Acked" />
                                  </div>
                                </Col>
                              </Row>
                            </Card>

                            <LiveWardMonitors patients={patients} />

                            <Card
                              ref={refTable}
                              title="Prioritised Patient Monitoring List"
                              extra={
                                <Space wrap>
                                  <Radio.Group
                                    value={statusFilter}
                                    onChange={(e) => setStatusFilter(e.target.value)}
                                    size="small"
                                    optionType="button"
                                    buttonStyle="solid"
                                    options={[
                                      { label: 'All', value: 'ALL' },
                                      { label: 'High', value: 'High' },
                                      { label: 'Medium', value: 'Medium' },
                                      { label: 'Low', value: 'Low' },
                                      { label: 'No data', value: 'No data' }
                                    ]}
                                  />
                                  <Select
                                    size="small"
                                    value={wardFilter}
                                    onChange={setWardFilter}
                                    options={wardOptions}
                                    style={{ width: 130 }}
                                  />
                                  <Input
                                    allowClear
                                    size="small"
                                    prefix={<SearchOutlined />}
                                    placeholder="Search name, code, ward..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    style={{ width: 210 }}
                                  />
                                </Space>
                              }
                            >
                              <Table
                                rowKey="_id"
                                columns={patientColumns}
                                dataSource={filteredPatients}
                                pagination={{ pageSize: 6, showSizeChanger: false }}
                                scroll={{ x: 820 }}
                                locale={{
                                  emptyText: <Empty description="No matching fictional patients." />
                                }}
                                rowClassName={(record) =>
                                  record._id === selectedPatientId
                                    ? 'sw-row-selected'
                                    : 'sw-row-clickable'
                                }
                                onRow={(record) => ({
                                  onClick: () => loadPatientDetail(record._id)
                                })}
                              />
                            </Card>
                          </Space>
                        )
                      },
                      {
                        key: 'alerts',
                        label: (
                          <Space size={6}>
                            <BellOutlined />
                            <span>Alert Centre</span>
                            {summary.openAlerts > 0 && (
                              <Badge count={summary.openAlerts} size="small" />
                            )}
                          </Space>
                        ),
                        children: (
                          <Card
                            title="Demonstration Alert Centre"
                            extra={
                              <Space wrap>
                                <Select
                                  size="small"
                                  value={alertSeverityFilter}
                                  onChange={setAlertSeverityFilter}
                                  style={{ width: 140 }}
                                  options={[
                                    { label: 'All Severities', value: 'ALL' },
                                    { label: 'Critical Only', value: 'critical' },
                                    { label: 'Review Only', value: 'warning' }
                                  ]}
                                />
                                <Space size={6}>
                                  <Text type="secondary" style={{ fontSize: 12 }}>
                                    Show acknowledged
                                  </Text>
                                  <Switch
                                    size="small"
                                    checked={showAcknowledged}
                                    onChange={setShowAcknowledged}
                                  />
                                </Space>
                              </Space>
                            }
                          >
                            {filteredAlerts.length === 0 ? (
                              <Empty description="No alerts match the current filters." />
                            ) : (
                              <Space direction="vertical" size={12} style={{ width: '100%' }}>
                                {filteredAlerts.map((alert) => {
                                  const isAck = alert.status === 'acknowledged';
                                  const isAckFormOpen = ackTargetId === alert._id;
                                  const categoryLabel =
                                    ALERT_CATEGORY_LABELS[alert.type] || alert.type;

                                  return (
                                    <Card
                                      key={alert._id}
                                      size="small"
                                      className={`sw-alert-item ${
                                        alert.severity === 'critical'
                                          ? 'sw-alert-critical'
                                          : 'sw-alert-warning'
                                      } ${isAck ? 'sw-alert-ack' : ''}`}
                                    >
                                      <div className="sw-alert-header">
                                        <Space wrap>
                                          <Tag
                                            color={
                                              alert.severity === 'critical' ? 'red' : 'gold'
                                            }
                                          >
                                            {alert.severity === 'critical' ? 'Critical' : 'Review'}
                                          </Tag>
                                          <Text strong>{alert.title}</Text>
                                        </Space>
                                        <Badge
                                          status={isAck ? 'default' : 'warning'}
                                          text={isAck ? 'Acknowledged' : 'Open'}
                                        />
                                      </div>

                                      <Space wrap size={16} style={{ marginTop: 6, fontSize: 12 }}>
                                        <Text type="secondary">
                                          <strong>Category:</strong> {categoryLabel}
                                        </Text>
                                        <Text type="secondary">
                                          <strong>Patient:</strong> {alert.patientName} (
                                          {alert.patientCode}) • {alert.ward} / Bed {alert.bed}
                                        </Text>
                                        <Text type="secondary">
                                          <strong>Raised:</strong> {formatDateTime(alert.createdAt)}
                                        </Text>
                                      </Space>

                                      <Paragraph style={{ margin: '8px 0 0' }}>
                                        {alert.rationale}
                                      </Paragraph>

                                      {isAck ? (
                                        <div className="sw-ack-record">
                                          Reviewed by <strong>{alert.acknowledgedBy}</strong> on{' '}
                                          {formatDateTime(alert.acknowledgedAt)}
                                          {alert.actionNote ? ` — Note: ${alert.actionNote}` : ''}
                                        </div>
                                      ) : (
                                        <div style={{ marginTop: 10 }}>
                                          {!isAckFormOpen ? (
                                            <Button
                                              type="primary"
                                              size="small"
                                              onClick={() => {
                                                setAckTargetId(alert._id);
                                                setAckError('');
                                                setAckNote('');
                                              }}
                                            >
                                              Acknowledge Review
                                            </Button>
                                          ) : (
                                            <form
                                              className="sw-ack-form"
                                              onSubmit={(e) => handleAcknowledgeSubmit(e, alert._id)}
                                            >
                                              <Row gutter={[12, 8]}>
                                                <Col xs={24} sm={8}>
                                                  <label htmlFor={`ack-by-${alert._id}`}>
                                                    Staff label *
                                                  </label>
                                                  <Input
                                                    id={`ack-by-${alert._id}`}
                                                    size="small"
                                                    value={ackName}
                                                    onChange={(e) => setAckName(e.target.value)}
                                                    maxLength={100}
                                                    required
                                                  />
                                                </Col>
                                                <Col xs={24} sm={16}>
                                                  <label htmlFor={`ack-note-${alert._id}`}>
                                                    Action / review note (optional)
                                                  </label>
                                                  <Input
                                                    id={`ack-note-${alert._id}`}
                                                    size="small"
                                                    placeholder="e.g., Escalated to duty doctor in simulation"
                                                    value={ackNote}
                                                    onChange={(e) => setAckNote(e.target.value)}
                                                    maxLength={500}
                                                  />
                                                </Col>
                                              </Row>
                                              {ackError && (
                                                <Alert
                                                  type="error"
                                                  message={ackError}
                                                  showIcon
                                                  style={{ marginTop: 8 }}
                                                />
                                              )}
                                              <Space style={{ marginTop: 10 }}>
                                                <Button
                                                  type="primary"
                                                  size="small"
                                                  htmlType="submit"
                                                  loading={submittingAck}
                                                >
                                                  Confirm Acknowledgement
                                                </Button>
                                                <Button
                                                  size="small"
                                                  onClick={() => setAckTargetId(null)}
                                                  disabled={submittingAck}
                                                >
                                                  Cancel
                                                </Button>
                                              </Space>
                                            </form>
                                          )}
                                        </div>
                                      )}
                                    </Card>
                                  );
                                })}
                              </Space>
                            )}
                          </Card>
                        )
                      },
                      {
                        key: 'ml',
                        label: (
                          <span>
                            <RobotOutlined /> Python ML Predictor
                          </span>
                        ),
                        children: (
                          <Row gutter={16}>
                            <Col xs={24} lg={12}>
                              <Card
                                title="Test Python Prediction Models (Good / Need Attention / Bad / Severe)"
                                size="small"
                              >
                                <Form
                                  form={mlForm}
                                  layout="vertical"
                                  initialValues={DEFAULT_OBS_VALUES}
                                  onFinish={handleRunPlaygroundPrediction}
                                >
                                  <Row gutter={12}>
                                    <Col span={12}>
                                      <Form.Item name="temperature" label="Temperature (°C)">
                                        <InputNumber step={0.1} min={34} max={42} style={{ width: '100%' }} />
                                      </Form.Item>
                                    </Col>
                                    <Col span={12}>
                                      <Form.Item name="heartRate" label="Heart Rate (bpm)">
                                        <InputNumber min={30} max={200} style={{ width: '100%' }} />
                                      </Form.Item>
                                    </Col>
                                    <Col span={12}>
                                      <Form.Item name="respiratoryRate" label="Respiratory Rate (/min)">
                                        <InputNumber min={6} max={50} style={{ width: '100%' }} />
                                      </Form.Item>
                                    </Col>
                                    <Col span={12}>
                                      <Form.Item name="spo2" label="SpO₂ (%)">
                                        <InputNumber min={70} max={100} style={{ width: '100%' }} />
                                      </Form.Item>
                                    </Col>
                                    <Col span={12}>
                                      <Form.Item name="systolicBP" label="Systolic BP (mmHg)">
                                        <InputNumber min={60} max={230} style={{ width: '100%' }} />
                                      </Form.Item>
                                    </Col>
                                    <Col span={12}>
                                      <Form.Item name="bowelStatus" label="Bowel Status">
                                        <Select
                                          options={[
                                            { value: 'Passing', label: 'Passing' },
                                            { value: 'Reduced', label: 'Reduced' },
                                            { value: 'Not passing', label: 'Not passing' }
                                          ]}
                                        />
                                      </Form.Item>
                                    </Col>
                                    <Col span={24}>
                                      <Form.Item name="painScore" label="Pain Score (0–10)">
                                        <Slider min={0} max={10} marks={{ 0: '0', 5: '5', 10: '10' }} />
                                      </Form.Item>
                                    </Col>
                                  </Row>

                                  <Row gutter={[8, 8]} style={{ marginBottom: 12 }}>
                                    {ASSESSMENT_CHECKBOXES.map(({ key, label }) => (
                                      <Col xs={12} sm={8} key={key}>
                                        <Form.Item name={key} valuePropName="checked" style={{ marginBottom: 0 }}>
                                          <Checkbox>{label}</Checkbox>
                                        </Form.Item>
                                      </Col>
                                    ))}
                                  </Row>

                                  <Space>
                                    <Button
                                      type="primary"
                                      htmlType="submit"
                                      icon={<RobotOutlined />}
                                      loading={mlLoading}
                                    >
                                      Run Python Prediction
                                    </Button>
                                    <Button
                                      onClick={() =>
                                        mlForm.setFieldsValue({
                                          ...DEFAULT_OBS_VALUES,
                                          temperature: 38.6,
                                          heartRate: 122,
                                          respiratoryRate: 26,
                                          spo2: 89,
                                          breathlessness: true,
                                          painScore: 8
                                        })
                                      }
                                    >
                                      Load Severe Sample
                                    </Button>
                                  </Space>
                                </Form>
                              </Card>
                            </Col>

                            <Col xs={24} lg={12}>
                              <Card title="Prediction Output" size="small">
                                {mlLoading ? (
                                  <div style={{ textAlign: 'center', padding: 40 }}>
                                    <Spin tip="Running scikit-learn models..." />
                                  </div>
                                ) : mlResult ? (
                                  renderMlPredictionCard(mlResult)
                                ) : (
                                  <Empty description='Adjust vitals or load a sample, then click "Run Python Prediction".' />
                                )}
                              </Card>
                            </Col>
                          </Row>
                        )
                      }
                    ]}
                  />
                </div>
              </Space>
            )}
          </Content>
        </Layout>
      </Layout>

      <Drawer
        title={
          patientDetail?.patient ? (
            <div>
              <div>{patientDetail.patient.name}</div>
              <Text type="secondary" style={{ fontSize: 12, fontWeight: 400 }}>
                {patientDetail.patient.patientCode} • {patientDetail.patient.ward} / Bed{' '}
                {patientDetail.patient.bed}
              </Text>
            </div>
          ) : (
            'Patient Details'
          )
        }
        placement="right"
        width={620}
        open={Boolean(selectedPatientId)}
        onClose={() => setSelectedPatientId(null)}
        extra={
          patientDetail && (
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => {
                obsForm.setFieldsValue(DEFAULT_OBS_VALUES);
                setObsModalOpen(true);
              }}
            >
              Add Observation
            </Button>
          )
        }
      >
        {detailLoading ? (
          <div style={{ textAlign: 'center', padding: '40px 0' }}>
            <Spin tip="Loading patient record..." />
          </div>
        ) : detailError ? (
          <Alert type="error" showIcon message={detailError} />
        ) : (
          patientDetail && (
            <Tabs
              items={[
                {
                  key: 'summary',
                  label: 'Overview & Guidance',
                  children: (
                    <Space direction="vertical" size={16} style={{ width: '100%' }}>
                      <Alert
                        type="warning"
                        showIcon
                        message="Simulation record only. Never delay emergency escalation based on prototype status."
                      />

                      {patientDetail.riskSummary?.dataQualityWarnings?.length > 0 && (
                        <Alert
                          type="info"
                          showIcon
                          message="Data Quality Warning"
                          description={patientDetail.riskSummary.dataQualityWarnings.join(' ')}
                        />
                      )}

                      <Space align="center">
                        <Text strong>Risk Classification:</Text>
                        <ReviewStatusTag
                          status={
                            patientDetail.riskSummary?.riskLevel ||
                            patientDetail.riskSummary?.reviewStatus
                          }
                        />
                      </Space>
                      <Descriptions bordered size="small" column={2}>
                        <Descriptions.Item label="Procedure" span={2}>
                          {patientDetail.patient.procedure}
                        </Descriptions.Item>
                        <Descriptions.Item label="Surgery Date">
                          {formatDateOnly(patientDetail.patient.surgeryDate)}
                        </Descriptions.Item>
                        <Descriptions.Item label="Post-Op Day">
                          Day {patientDetail.patient.postOpDay}
                        </Descriptions.Item>
                        <Descriptions.Item label="Surgeon">
                          {patientDetail.patient.surgeon}
                        </Descriptions.Item>
                        <Descriptions.Item label="Age / Sex (Mock)">
                          {patientDetail.patient.age} yrs • {patientDetail.patient.sex}
                        </Descriptions.Item>
                        <Descriptions.Item label="Allergies" span={2}>
                          {patientDetail.patient.allergies?.length
                            ? patientDetail.patient.allergies.join(', ')
                            : 'None recorded'}
                        </Descriptions.Item>
                        <Descriptions.Item label="History" span={2}>
                          {patientDetail.patient.history?.length
                            ? patientDetail.patient.history.join('; ')
                            : 'None recorded'}
                        </Descriptions.Item>
                      </Descriptions>

                      {patientDetail.riskSummary?.flags?.length > 0 && (
                        <div>
                          <Title level={5}>Active Risk Indicators</Title>
                          <Space direction="vertical" size={8} style={{ width: '100%' }}>
                            {patientDetail.riskSummary.flags.map((flag, idx) => (
                              <Alert
                                key={`${flag.type}-${idx}`}
                                type={flag.severity === 'critical' ? 'error' : 'warning'}
                                showIcon
                                message={`${flag.complicationScope ? `[${flag.complicationScope}] ` : ''}${flag.title}`}
                                description={flag.rationale}
                              />
                            ))}
                          </Space>
                        </div>
                      )}

                      {patientDetail.riskSummary?.nursingGuidance?.length > 0 && (
                        <Card size="small" title="Protocol-Based Nursing Guidance (Reference Only)">
                          <ul style={{ margin: 0, paddingLeft: 18 }}>
                            {patientDetail.riskSummary.nursingGuidance.map((item, i) => (
                              <li key={i} style={{ marginBottom: 4 }}>
                                <Text>{item}</Text>
                              </li>
                            ))}
                          </ul>
                        </Card>
                      )}
                    </Space>
                  )
                },
                {
                  key: 'timeline',
                  label: `Trends & Timeline (${patientDetail.observations.length})`,
                  children:
                    patientDetail.observations.length === 0 ? (
                      <Empty description="No observations recorded yet for this patient." />
                    ) : (
                      <div>
                        <VitalTrendsChart observations={patientDetail.observations} />
                        <Timeline
                          items={patientDetail.observations.map((obs) => {
                          const activeSymptoms = ASSESSMENT_CHECKBOXES.filter((c) => obs[c.key]).map(
                            (c) => c.label
                          );
                          return {
                            dot: <ClockCircleOutlined />,
                            children: (
                              <Card size="small">
                                <div className="sw-timeline-head">
                                  <Text strong>{formatDateTime(obs.recordedAt)}</Text>
                                  <Text type="secondary" style={{ fontSize: 12 }}>
                                    {obs.recordedBy}
                                  </Text>
                                </div>
                                <div className="sw-vitals-grid">
                                  <div>Temp: {Number(obs.temperature).toFixed(1)} °C</div>
                                  <div>HR: {obs.heartRate} bpm</div>
                                  <div>RR: {obs.respiratoryRate} /min</div>
                                  <div>
                                    BP: {obs.systolicBP}/{obs.diastolicBP} mmHg
                                  </div>
                                  <div>SpO₂: {obs.spo2}%</div>
                                  <div>Pain: {obs.painScore}/10</div>
                                  <div>Bowel: {obs.bowelStatus}</div>
                                </div>
                                {activeSymptoms.length > 0 && (
                                  <div style={{ marginTop: 8 }}>
                                    <Tag color="gold">Findings: {activeSymptoms.join(', ')}</Tag>
                                  </div>
                                )}
                                {obs.notes && (
                                  <Paragraph
                                    type="secondary"
                                    style={{ marginTop: 6, marginBottom: 0, fontSize: 12 }}
                                  >
                                    {obs.notes}
                                  </Paragraph>
                                )}
                              </Card>
                            )
                          };
                        })}
                        />
                      </div>
                    )
                },
                {
                  key: 'ml',
                  label: 'Python ML Prediction',
                  children: (
                    <Space direction="vertical" size={12} style={{ width: '100%' }}>
                      <Button
                        type="primary"
                        icon={<RobotOutlined />}
                        loading={drawerPredictLoading}
                        disabled={patientDetail.observations.length === 0}
                        onClick={() => handleRunDrawerPrediction(patientDetail.patient._id)}
                      >
                        Predict Latest Observation with Python Models
                      </Button>
                      {patientDetail.observations.length === 0 && (
                        <Alert
                          type="info"
                          showIcon
                          message="Record an observation first to run the Python ML prediction."
                        />
                      )}
                      {renderMlPredictionCard(drawerPrediction)}
                    </Space>
                  )
                }
              ]}
            />
          )
        )}
      </Drawer>

      <Modal
        title="Record Post-Operative Observation"
        open={obsModalOpen}
        onCancel={() => !submittingObs && setObsModalOpen(false)}
        footer={null}
        width={680}
        destroyOnClose
      >
        <Alert
          type="error"
          showIcon
          message="Emergency escalation notice"
          description="Emergency symptoms (chest pain, severe breathlessness, acute deterioration) require immediate use of the hospital emergency pathway. Staff must not wait for this application."
          style={{ marginBottom: 16 }}
        />

        <Form
          form={obsForm}
          layout="vertical"
          initialValues={DEFAULT_OBS_VALUES}
          onFinish={handleObservationSubmit}
        >
          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <Form.Item
                name="temperature"
                label="Temperature (°C)"
                rules={[
                  { required: true, message: 'Temperature is required' },
                  { type: 'number', min: 30, max: 45, message: 'Must be 30–45 °C' }
                ]}
              >
                <InputNumber step={0.1} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item
                name="heartRate"
                label="Heart rate (beats/min)"
                rules={[
                  { required: true, message: 'Heart rate is required' },
                  { type: 'number', min: 20, max: 250, message: 'Must be 20–250 bpm' }
                ]}
              >
                <InputNumber style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item
                name="respiratoryRate"
                label="Respiratory rate (breaths/min)"
                rules={[
                  { required: true, message: 'Respiratory rate is required' },
                  { type: 'number', min: 4, max: 60, message: 'Must be 4–60 /min' }
                ]}
              >
                <InputNumber style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item
                name="spo2"
                label="SpO₂ (%)"
                rules={[
                  { required: true, message: 'SpO₂ is required' },
                  { type: 'number', min: 40, max: 100, message: 'Must be 40–100%' }
                ]}
              >
                <InputNumber style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item
                name="systolicBP"
                label="Systolic BP (mmHg)"
                rules={[
                  { required: true, message: 'Systolic BP is required' },
                  { type: 'number', min: 40, max: 280, message: 'Must be 40–280 mmHg' }
                ]}
              >
                <InputNumber style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item
                name="diastolicBP"
                label="Diastolic BP (mmHg)"
                dependencies={['systolicBP']}
                rules={[
                  { required: true, message: 'Diastolic BP is required' },
                  { type: 'number', min: 20, max: 180, message: 'Must be 20–180 mmHg' },
                  ({ getFieldValue }) => ({
                    validator(_, value) {
                      const sbp = getFieldValue('systolicBP');
                      if (value != null && sbp != null && value > sbp) {
                        return Promise.reject(new Error('Diastolic BP cannot exceed Systolic BP'));
                      }
                      return Promise.resolve();
                    }
                  })
                ]}
              >
                <InputNumber style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item
                name="painScore"
                label="Pain score (0–10)"
                rules={[{ required: true, message: 'Pain score is required' }]}
              >
                <Slider min={0} max={10} marks={{ 0: '0', 5: '5', 10: '10' }} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item
                name="bowelStatus"
                label="Bowel status"
                rules={[{ required: true, message: 'Bowel status is required' }]}
              >
                <Select
                  options={[
                    { value: 'Passing', label: 'Passing' },
                    { value: 'Reduced', label: 'Reduced' },
                    { value: 'Not passing', label: 'Not passing' }
                  ]}
                />
              </Form.Item>
            </Col>
          </Row>

          <Card size="small" title="Assessment findings" style={{ marginBottom: 16 }}>
            <Row gutter={[8, 8]}>
              {ASSESSMENT_CHECKBOXES.map(({ key, label }) => (
                <Col xs={24} sm={8} key={key}>
                  <Form.Item name={key} valuePropName="checked" style={{ marginBottom: 0 }}>
                    <Checkbox>{label}</Checkbox>
                  </Form.Item>
                </Col>
              ))}
            </Row>
          </Card>

          <Form.Item
            name="recordedBy"
            label="Recorded by"
            rules={[
              { required: true, whitespace: true, message: 'Recorded-by label is required' },
              { max: 100, message: 'Must be 100 characters or fewer' }
            ]}
          >
            <Input maxLength={100} />
          </Form.Item>

          <Form.Item name="notes" label="Nursing notes (optional)">
            <Input.TextArea
              rows={3}
              maxLength={1000}
              placeholder="Enter mock nursing notes or observations..."
            />
          </Form.Item>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <Button onClick={() => setObsModalOpen(false)} disabled={submittingObs}>
              Cancel
            </Button>
            <Button type="primary" htmlType="submit" loading={submittingObs}>
              Save observation
            </Button>
          </div>
        </Form>
      </Modal>

      <Modal
        title="Admit Fictional Post-Op Patient"
        open={admitModalOpen}
        onCancel={() => !submittingAdmit && setAdmitModalOpen(false)}
        footer={null}
        width={600}
        destroyOnClose
      >
        <Form form={admitForm} layout="vertical" onFinish={handleAdmitSubmit}>
          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <Form.Item
                name="patientCode"
                label="Patient Code"
                rules={[{ required: true, message: 'Patient code is required' }]}
              >
                <Input placeholder="e.g., DEMO-SW-107" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item
                name="name"
                label="Patient Name (Fictional)"
                rules={[{ required: true, message: 'Name is required' }]}
              >
                <Input placeholder="e.g., Rohan Mehta (Demo)" />
              </Form.Item>
            </Col>
            <Col xs={12} sm={8}>
              <Form.Item
                name="age"
                label="Age"
                rules={[{ required: true, message: 'Age is required' }]}
              >
                <InputNumber min={0} max={120} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={12} sm={8}>
              <Form.Item name="sex" label="Sex" rules={[{ required: true, message: 'Required' }]}>
                <Select
                  options={[
                    { value: 'Female', label: 'Female' },
                    { value: 'Male', label: 'Male' },
                    { value: 'Other', label: 'Other' }
                  ]}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item name="postOpDay" label="Post-Op Day" initialValue={0}>
                <InputNumber min={0} max={365} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={12}>
              <Form.Item
                name="ward"
                label="Ward"
                rules={[{ required: true, message: 'Ward is required' }]}
              >
                <Input placeholder="e.g., Surg-A" />
              </Form.Item>
            </Col>
            <Col xs={12}>
              <Form.Item
                name="bed"
                label="Bed"
                rules={[{ required: true, message: 'Bed is required' }]}
              >
                <Input placeholder="e.g., A-14" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item
                name="procedure"
                label="Surgical Procedure"
                rules={[{ required: true, message: 'Procedure is required' }]}
              >
                <Input placeholder="e.g., Laparoscopic Cholecystectomy" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item
                name="surgeon"
                label="Surgeon (Mock)"
                rules={[{ required: true, message: 'Surgeon is required' }]}
              >
                <Input placeholder="e.g., Dr. R. Nair (Mock)" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="surgeryDate" label="Surgery Date">
                <DatePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="allergies" label="Allergies (comma-separated)">
                <Input placeholder="e.g., Penicillin" />
              </Form.Item>
            </Col>
            <Col span={24}>
              <Form.Item name="history" label="Relevant History (comma-separated)">
                <Input placeholder="e.g., Mild hypertension (mock record)" />
              </Form.Item>
            </Col>
          </Row>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <Button onClick={() => setAdmitModalOpen(false)} disabled={submittingAdmit}>
              Cancel
            </Button>
            <Button type="primary" htmlType="submit" loading={submittingAdmit}>
              Admit Patient
            </Button>
          </div>
        </Form>
      </Modal>

      <Tour open={tourOpen} onClose={() => setTourOpen(false)} steps={tourSteps} />

      <FloatButton.Group shape="circle" style={{ right: 24, bottom: 24 }}>
        <FloatButton
          icon={<ExperimentOutlined />}
          tooltip="Simulate Mock Data"
          onClick={handleSimulateMockData}
        />
        <FloatButton
          icon={<CompassOutlined />}
          tooltip="Guided Tour"
          onClick={() => setTourOpen(true)}
        />
        <FloatButton.BackTop />
      </FloatButton.Group>
    </ConfigProvider>
  );
}
