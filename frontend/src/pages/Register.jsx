// src/pages/Register.jsx
import React, { useState } from "react";
import { Link, useNavigate } from "react-router";
import {jwtDecode} from "jwt-decode";
import api from "../api";
import { ACCESS_TOKEN, REFRESH_TOKEN } from "../constants";

const Register = () => {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    username: "",
    email: "",
    first_name: "",
    last_name: "",
    password: "",
    password2: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((s) => ({ ...s, [name]: value }));
  };

  const saveTokens = ({ access, refresh }) => {
    if (access) localStorage.setItem(ACCESS_TOKEN, access);
    if (refresh) localStorage.setItem(REFRESH_TOKEN, refresh);
    if (access) api.defaults.headers.common.Authorization = `Bearer ${access}`;
  };

  const handleSuccess = (data) => {
    try {
      // optional: decode token for quick info
      if (data?.tokens?.access) {
        jwtDecode(data.tokens.access);
      }
    } catch (e) {
      // ignore decode errors
    }
    saveTokens(data.tokens || {});
    setSuccessMsg("Account created — redirecting...");
    // small delay to show message (optional)
    setTimeout(() => navigate("/", { replace: true }), 700);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    // client-side password match
    if (form.password !== form.password2) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    const payload = {
      username: form.username,
      email: form.email,
      first_name: form.first_name,
      last_name: form.last_name,
      password: form.password,
      password2: form.password2,
    };

    try {
      const res = await api.post("/register/", payload);
      // expected shape: { user, tokens: { access, refresh } }
      if ((res.status === 201 || res.status === 200) && res.data?.tokens) {
        handleSuccess(res.data);
      } else if (res.data) {
        // server returned something unexpected but with data
        setError(res.data.detail || "Unexpected server response.");
      } else {
        setError("Unexpected server response.");
      }
    } catch (err) {
      if (err.response) {
        // validation errors often come as an object of field errors
        const data = err.response.data;
        if (typeof data === "object" && !data.detail) {
          // flatten field errors into a string
          const msgs = Object.entries(data)
            .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(" ") : v}`)
            .join(" • ");
          setError(msgs || "Validation error");
        } else {
          setError(data.detail || "Registration failed");
        }
      } else {
        setError("Network error. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 520, margin: "3rem auto", padding: 20, border: "1px solid #eee", borderRadius: 8 }}>
      <h2 style={{ marginBottom: 12 }}>Create an account</h2>

      {error && (
        <div style={{ marginBottom: 12, color: "white", background: "#e53e3e", padding: 8, borderRadius: 4 }}>
          {error}
        </div>
      )}

      {successMsg && (
        <div style={{ marginBottom: 12, color: "white", background: "#22c55e", padding: 8, borderRadius: 4 }}>
          {successMsg}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div style={{ display: "grid", gap: 12 }}>
          <label>
            Username
            <input
              name="username"
              value={form.username}
              onChange={handleChange}
              required
              autoComplete="username"
              style={{ display: "block", width: "100%", padding: 8, marginTop: 6 }}
            />
          </label>

          <label>
            Email
            <input
              name="email"
              value={form.email}
              onChange={handleChange}
              required
              type="email"
              autoComplete="email"
              style={{ display: "block", width: "100%", padding: 8, marginTop: 6 }}
            />
          </label>

          <div style={{ display: "flex", gap: 8 }}>
            <label style={{ flex: 1 }}>
              First name
              <input
                name="first_name"
                value={form.first_name}
                onChange={handleChange}
                style={{ display: "block", width: "100%", padding: 8, marginTop: 6 }}
              />
            </label>

            <label style={{ flex: 1 }}>
              Last name
              <input
                name="last_name"
                value={form.last_name}
                onChange={handleChange}
                style={{ display: "block", width: "100%", padding: 8, marginTop: 6 }}
              />
            </label>
          </div>

          <label>
            Password
            <input
              name="password"
              value={form.password}
              onChange={handleChange}
              required
              type="password"
              autoComplete="new-password"
              style={{ display: "block", width: "100%", padding: 8, marginTop: 6 }}
            />
          </label>

          <label>
            Confirm password
            <input
              name="password2"
              value={form.password2}
              onChange={handleChange}
              required
              type="password"
              autoComplete="new-password"
              style={{ display: "block", width: "100%", padding: 8, marginTop: 6 }}
            />
          </label>
        </div>

        <div style={{ marginTop: 14 }}>
          <button type="submit" disabled={loading} style={{ padding: "8px 14px" }}>
            {loading ? "Creating account..." : "Create account"}
          </button>
        </div>

        <div style={{ marginTop: 12 }}>
          Already have an account? <Link to="/login">Sign in</Link>
        </div>
      </form>
    </div>
  );
};

export default Register;
