
import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Plane,
  Factory,
  CalendarClock,
  Rocket,
  CheckCircle2,
  Brain,
  AlertTriangle
} from "lucide-react";

import {
  getRecommendations,
  executeDecision,
  getShipmentPrediction
} from "../services/api";

const icons = {
  "Air Freight": Plane,
  "Secondary Supplier": Factory,
  "Delay Launch": CalendarClock
};

const theme = {
  "Air Freight": "#0ea5e9",
  "Secondary Supplier": "#a855f7",
  "Delay Launch": "#f59e0b"
};

const riskColors = {
  Low: "#10b981",
  Medium: "#f59e0b",
  High: "#ef4444"
};

export default function ShipmentDetail() {
  const { id } = useParams();

  const [options, setOptions] = useState([]);
  const [selected, setSelected] = useState(null);
  const [confirm, setConfirm] = useState(false);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  // ML prediction state
  const [prediction, setPrediction] = useState(null);
  const [predictionLoading, setPredictionLoading] = useState(true);
  const [predictionError, setPredictionError] = useState("");

  useEffect(() => {
    let active = true;

    // Fetch recommendations
    getRecommendations(id)
      .then((data) => {
        if (active) {
          setOptions(data.options || []);
        }
      })
      .catch((error) => {
        console.error("Unable to load recommendations:", error);
      });

    // Fetch XGBoost prediction
    setPredictionLoading(true);
    setPredictionError("");

    getShipmentPrediction(id)
      .then((data) => {
        if (active) {
          setPrediction(data.prediction);
        }
      })
      .catch((error) => {
        if (active) {
          setPredictionError(
            error.response?.data?.detail ||
            "Unable to load ML prediction."
          );
        }
      })
      .finally(() => {
        if (active) {
          setPredictionLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [id]);

  const chosen = options.find((o) => o.id === selected);

  const run = async () => {
    setLoading(true);

    try {
      const res = await executeDecision(id, selected);

      if (res.status === "success") {
        setDone(true);
      }
    } catch (error) {
      console.error("Decision execution failed:", error);
      alert(
        error.response?.data?.detail ||
        "Unable to execute decision."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Link to="/" className="back">
        <ArrowLeft size={16} /> Back to alerts
      </Link>

      <h1 className="page-title">
        Recommendations for {id}
      </h1>

      <p className="sub">
        Choose from feasible options that balance cost and delivery time
      </p>

      {/* XGBOOST PREDICTION CARD */}

      <div
        style={{
          background: "var(--card, #ffffff)",
          border: "1px solid var(--border, #e5e7eb)",
          borderRadius: 16,
          padding: 22,
          marginBottom: 28
        }}
      >
        <h2
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            fontSize: 19,
            marginTop: 0
          }}
        >
          <Brain size={22} />
          AI Shipment Delay Prediction
        </h2>

        {predictionLoading ? (
          <p>Loading XGBoost prediction...</p>
        ) : prediction ? (
          <>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                marginBottom: 20
              }}
            >
              <AlertTriangle
                color={riskColors[prediction.risk_category] || "#64748b"}
                size={24}
              />

              <strong
                style={{
                  color:
                    riskColors[prediction.risk_category] || "#64748b",
                  fontSize: 18
                }}
              >
                {prediction.risk_category} Risk
              </strong>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
                gap: 18
              }}
            >
              <div>
                <p style={{ color: "var(--muted, #64748b)", marginBottom: 5 }}>
                  Delay Probability
                </p>
                <h2 style={{ margin: 0 }}>
                  {(prediction.delay_probability * 100).toFixed(2)}%
                </h2>
              </div>

              <div>
                <p style={{ color: "var(--muted, #64748b)", marginBottom: 5 }}>
                  Predicted Late Days
                </p>
                <h2 style={{ margin: 0 }}>
                  {prediction.predicted_days_late.toFixed(2)} days
                </h2>
              </div>

              <div>
                <p style={{ color: "var(--muted, #64748b)", marginBottom: 5 }}>
                  Predicted Late Risk
                </p>
                <h2 style={{ margin: 0 }}>
                  {prediction.predicted_late_risk === 1 ? "Late" : "On Time"}
                </h2>
              </div>

              <div>
                <p style={{ color: "var(--muted, #64748b)", marginBottom: 5 }}>
                  Model Version
                </p>
                <h2 style={{ margin: 0, fontSize: 17 }}>
                  {prediction.model_version}
                </h2>
              </div>
            </div>

            <p
              style={{
                fontSize: 12,
                color: "var(--muted, #64748b)",
                marginTop: 18,
                marginBottom: 0
              }}
            >
              Classification threshold: {prediction.classification_threshold}
            </p>
          </>
        ) : (
          <p style={{ color: "#d97706" }}>
            ML prediction unavailable: {predictionError}
          </p>
        )}
      </div>

      {/* RECOMMENDATION OPTIONS */}

      <div className="options">
        {options.map((o, i) => {
          const Icon = icons[o.type] || Rocket;

          return (
            <motion.div
              key={o.id}
              style={{ "--o": theme[o.type] || "#6366f1" }}
              className={`option ${selected === o.id ? "sel" : ""}`}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.12 }}
              whileHover={{ y: -6, scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => !done && setSelected(o.id)}
            >
              <div className="tag">Pareto option</div>

              <h3>
                <span className="o-icon">
                  <Icon size={22} />
                </span>
                {" "}{o.type}
              </h3>

              <div className="row">
                <span>Extra cost</span>
                <b>₹{o.extra_cost.toLocaleString("en-IN")}</b>
              </div>

              <div className="row">
                <span>Delivery time</span>
                <b>
                  {o.delivery_days}{" "}
                  {o.delivery_days === 1 ? "day" : "days"}
                </b>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* EXECUTE DECISION */}

      {done ? (
        <motion.p
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="good"
          style={{
            marginTop: 28,
            display: "flex",
            gap: 8,
            alignItems: "center"
          }}
        >
          <CheckCircle2 size={20} />
          Decision executed: {chosen?.type}
        </motion.p>
      ) : (
        <motion.button
          className="btn"
          disabled={!selected}
          onClick={() => setConfirm(true)}
          whileHover={{ scale: selected ? 1.04 : 1 }}
          whileTap={{ scale: 0.96 }}
        >
          <Rocket size={18} /> Execute Decision
        </motion.button>
      )}

      {/* CONFIRMATION MODAL */}

      <AnimatePresence>
        {confirm && (
          <motion.div
            className="overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !loading && setConfirm(false)}
          >
            <motion.div
              className="modal"
              initial={{ scale: 0.85, y: 30 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
            >
              {done ? (
                <>
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 260 }}
                  >
                    <CheckCircle2 size={64} color="#10b981" />
                  </motion.div>

                  <h3>Decision executed!</h3>

                  <p>
                    {chosen?.type} has been saved for {id}.
                  </p>

                  <div className="btns">
                    <Link to="/analytics" className="btn">
                      View Analytics
                    </Link>
                  </div>
                </>
              ) : (
                <>
                  <h3>Confirm decision</h3>

                  <p>
                    Execute <b>{chosen?.type}</b> for {id}?
                    Extra cost: ₹
                    {chosen?.extra_cost.toLocaleString("en-IN")}
                  </p>

                  <div className="btns">
                    <button
                      className="btn ghost"
                      onClick={() => setConfirm(false)}
                    >
                      Cancel
                    </button>

                    <button
                      className="btn"
                      onClick={run}
                      disabled={loading}
                    >
                      {loading ? "Executing..." : "Confirm"}
                    </button>
                  </div>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
