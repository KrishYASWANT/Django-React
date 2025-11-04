// src/pages/Login.jsx
import React, { useState } from "react";
import { useNavigate, Link } from "react-router";
import {jwtDecode} from "jwt-decode";
import api from "../api";
import { ACCESS_TOKEN, REFRESH_TOKEN } from "../constants";

const Login = () => {
  const navigate = useNavigate();

  const [form, setForm] = useState({ username: "", email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [useEmail, setUseEmail] = useState(false); // toggle if you want email login

  const handleChange = (e) => {
    setForm((s) => ({ ...s, [e.target.name]: e.target.value }));
  };

  const saveTokens = ({ access, refresh }) => {
    if (access) localStorage.setItem(ACCESS_TOKEN, access);
    if (refresh) localStorage.setItem(REFRESH_TOKEN, refresh);
    // set default header for future requests
    if (access) api.defaults.headers.common.Authorization = `Bearer ${access}`;
  };

  const handleSuccess = (data) => {
    // Optionally decode token to get quick user info
    try {
      const decoded = data?.tokens?.access ? jwtDecode(data.tokens.access) : null;
      // you could store user profile in context or localStorage if needed
      // localStorage.setItem("user", JSON.stringify(data.user));
    } catch (e) {
      console.warn("Failed to decode token", e);
    }
    // store tokens & navigate
    saveTokens(data.tokens || {});
    navigate("/", { replace: true }); // change redirect route as needed
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // build payload: either username+password or email+password
    const payload = useEmail
      ? { email: form.email, password: form.password }
      : { username: form.username, password: form.password };

    try {
      // call your backend login route (custom) - matches earlier examples
      const res = await api.post("/auth/login/", payload);

      // success shape expected: { user, tokens: { access, refresh } }
      if (res.status === 200 && res.data?.tokens) {
        handleSuccess(res.data);
      } else {
        setError("Unexpected response from server.");
      }
    } catch (err) {
      // handle expected validation/auth errors
      if (err.response) {
        // backend responded with 4xx or 5xx
        const status = err.response.status;
        if (status === 401 || status === 400) {
          setError(err.response.data.detail || "Invalid credentials");
        } else {
          setError(err.response.data?.detail || "Server error. Please try again.");
        }
      } else {
        // network / no response
        setError("Network error. Check your connection.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 420, margin: "3rem auto", padding: 20, border: "1px solid #eee", borderRadius: 8 }}>
      <h2 style={{ marginBottom: 12 }}>Sign in</h2>

      {error && (
        <div style={{ marginBottom: 12, color: "white", background: "#e53e3e", padding: 8, borderRadius: 4 }}>
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: 10 }}>
          <label style={{ display: "block", marginBottom: 6 }}>
            <input
              type="checkbox"
              checked={useEmail}
              onChange={() => setUseEmail((v) => !v)}
            />{" "}
            Sign in with email instead of username
          </label>
        </div>

        {!useEmail ? (
          <div style={{ marginBottom: 12 }}>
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
          </div>
        ) : (
          <div style={{ marginBottom: 12 }}>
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
          </div>
        )}

        <div style={{ marginBottom: 14 }}>
          <label>
            Password
            <input
              name="password"
              value={form.password}
              onChange={handleChange}
              required
              type="password"
              autoComplete="current-password"
              style={{ display: "block", width: "100%", padding: 8, marginTop: 6 }}
            />
          </label>
        </div>

        <button type="submit" disabled={loading} style={{ padding: "8px 14px" }}>
          {loading ? "Signing in..." : "Sign in"}
        </button>

        <div style={{ marginTop: 12 }}>
          <Link to="/register">Create an account</Link>
        </div>
      </form>
    </div>
  );
};

export default Login;
