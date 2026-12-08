
import { useEffect, useMemo, useState } from "react";
import Papa from "papaparse";
import {
  LayoutDashboard, Settings, Upload, Search, Download,
  Star, Sun, Moon, Monitor, X, ChevronLeft, ChevronRight
} from "lucide-react";
import "./App.css";

export default function App() {
  const [data, setData] = useState([]);
  const [fileName, setFileName] = useState("");
  const [search, setSearch] = useState("");
  const [classification, setClassification] = useState("All");
  const [type, setType] = useState("All");
  const [status, setStatus] = useState("All");
  const [starred, setStarred] = useState(
    () => JSON.parse(localStorage.getItem("starred") || "[]")
  );
  const [starOnly, setStarOnly] = useState(false);
  const [theme, setTheme] = useState(
    () => localStorage.getItem("theme") || "light"
  );
  const [settings, setSettings] = useState(false);
  const [selected, setSelected] = useState(null);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  // Save theme and starred records
  useEffect(() => {
    localStorage.setItem("theme", theme);
    localStorage.setItem("starred", JSON.stringify(starred));

    const applyTheme = () => {
      const dark = theme === "dark" ||
        (theme === "system" &&
          window.matchMedia("(prefers-color-scheme: dark)").matches);

      document.documentElement.dataset.theme = dark ? "dark" : "light";
    };

    applyTheme();
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    media.addEventListener("change", applyTheme);
    return () => media.removeEventListener("change", applyTheme);
  }, [theme, starred]);

  // Upload CSV
  const uploadCSV = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (result) => {
        setData(result.data);
        setFileName(file.name);
        setPage(1);
        setSelected(null);
      }
    });
  };

  // Available filter values
  const options = (key) => [
    ...new Set(data.map((item) => item[key]).filter(Boolean))
  ];

  // Filter records
  const filtered = useMemo(() => data.filter((item) => {
    const matchSearch = Object.values(item).some((value) =>
      String(value).toLowerCase().includes(search.toLowerCase())
    );

    return matchSearch &&
      (classification === "All" || item.classification === classification) &&
      (type === "All" || item.variantType === type) &&
      (status === "All" || item.filterStatus === status) &&
      (!starOnly || starred.includes(item.id));
  }), [data, search, classification, type, status, starOnly, starred]);

  // Clear filters
  const clearFilters = () => {
    setSearch("");
    setClassification("All");
    setType("All");
    setStatus("All");
    setStarOnly(false);
    setPage(1);
  };

  // Pagination
  const pages = Math.max(1, Math.ceil(filtered.length / limit));
  const currentPage = Math.min(page, pages);
  const rows = filtered.slice((currentPage - 1) * limit, currentPage * limit);
  const columns = Object.keys(data[0] || {});

  // Statistics
  const count = (key, value) =>
    data.filter((item) => item[key] === value).length;

  // Star / Unstar
  const toggleStar = (id) => {
    setStarred((old) =>
      old.includes(id) ? old.filter((x) => x !== id) : [...old, id]
    );
  };

  // Export filtered records
  const exportCSV = () => {
    const url = URL.createObjectURL(
      new Blob([Papa.unparse(filtered)], { type: "text/csv" })
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "genomic-variants.csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  // Badge colours
  const badgeColor = (value, key) => {
    const v = String(value || "").toLowerCase();

    if (key === "classification") {
      if (v.includes("pathogenic")) return "red";
      if (v.includes("benign")) return "green";
      if (v.includes("uncertain")) return "orange";
    }

    if (key === "filterStatus") {
      if (["pass", "passed"].includes(v)) return "green";
      if (["fail", "failed"].includes(v)) return "red";
      if (["warning", "pending"].includes(v)) return "orange";
    }

    return "gray";
  };

  return (
    <div className="app">
      <aside className="sidebar">
        <h2>🧬 GenomeX</h2>
        <p className="side-label">WORKSPACE</p>

        <button className="side-link active">
          <LayoutDashboard size={18} /> Dashboard
        </button>

        <button className="side-link" onClick={() => setSettings(!settings)}>
          <Settings size={18} /> Settings
        </button>

        {settings && (
          <div className="settings">
            <b>Appearance</b>
            {[
              ["light", Sun, "Light"],
              ["dark", Moon, "Dark"],
              ["system", Monitor, "System"]
            ].map(([value, Icon, label]) => (
              <button
                key={value}
                className={theme === value ? "chosen" : ""}
                onClick={() => setTheme(value)}
              >
                <Icon size={16} /> {label}
              </button>
            ))}
          </div>
        )}

        <p className="sidebar-bottom">Genomic Variant Explorer · v1.0</p>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <h1>Dashboard</h1>
            <p>Explore and manage genomic variants</p>
          </div>

          <label className="primary-btn">
            <Upload size={17} /> Upload CSV
            <input type="file" accept=".csv" hidden onChange={uploadCSV} />
          </label>
        </header>

        <section className="stats">
          {[
            ["Total Variants", data.length],
            ["Pathogenic", count("classification", "Pathogenic")],
            ["Benign", count("classification", "Benign")],
            ["Uncertain Significance", count("classification", "Uncertain Significance")],
            ["SNP", count("variantType", "SNP")],
            ["INDEL", count("variantType", "INDEL")]
          ].map(([label, value]) => (
            <div className="stat-card" key={label}>
              <span>{label}</span>
              <h2>{value.toLocaleString()}</h2>
            </div>
          ))}
        </section>

        <section className="data-section">
          <div className="section-heading">
            <div>
              <h2>Variant Data</h2>
              <p>{fileName || "Upload a CSV file to view records"}</p>
            </div>
            <button className="primary-btn" onClick={exportCSV} disabled={!data.length}>
              <Download size={16} /> Export
            </button>
          </div>

          <div className="filters">
            <div className="search">
              <Search size={16} />
              <input
                placeholder="Search all columns..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              />
            </div>

            {[
              [classification, setClassification, "All Classifications", "classification"],
              [type, setType, "All Variant Types", "variantType"],
              [status, setStatus, "All Filter Status", "filterStatus"]
            ].map(([value, setter, label, key]) => (
              <select
                key={key}
                value={value}
                onChange={(e) => { setter(e.target.value); setPage(1); }}
              >
                <option value="All">{label}</option>
                {options(key).map((v) => <option key={v}>{v}</option>)}
              </select>
            ))}

            <button className={starOnly ? "star-filter active" : "star-filter"}
              onClick={() => { setStarOnly(!starOnly); setPage(1); }}>
              <Star size={16} /> Starred
            </button>

            <button className="clear-btn" onClick={clearFilters}>
              <X size={15} /> Clear All
            </button>
          </div>

          <div className="table-info">
            <span>{filtered.length.toLocaleString()} records found</span>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>★</th>
                  {columns.map((col) => <th key={col}>{col}</th>)}
                </tr>
              </thead>
              <tbody>
                {rows.map((item, index) => (
                  <tr key={item.id || index} onClick={() => setSelected(item)}>
                    <td>
                      <button className="star-btn" onClick={(e) => {
                        e.stopPropagation();
                        toggleStar(item.id);
                      }}>
                        <Star size={16} fill={starred.includes(item.id) ? "currentColor" : "none"} />
                      </button>
                    </td>
                    {columns.map((col) => (
                      <td key={col}>
                        {["classification", "filterStatus"].includes(col) ? (
                          <span className={`badge ${badgeColor(item[col], col)}`}>
                            {item[col]}
                          </span>
                        ) : item[col] || "-"}
                      </td>
                    ))}
                  </tr>
                ))}
                {!rows.length && (
                  <tr><td className="empty" colSpan={columns.length + 1}>No records found</td></tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="pagination">
            <span>Rows per page</span>
            <select value={limit} onChange={(e) => { setLimit(+e.target.value); setPage(1); }}>
              {[10, 25, 50, 100].map((n) => <option key={n}>{n}</option>)}
            </select>
            <span>
              {filtered.length ? (currentPage - 1) * limit + 1 : 0}
              –{Math.min(currentPage * limit, filtered.length)} of {filtered.length}
            </span>
            <button disabled={currentPage === 1} onClick={() => setPage(page - 1)}>
              <ChevronLeft size={18} />
            </button>
            <button disabled={currentPage === pages} onClick={() => setPage(page + 1)}>
              <ChevronRight size={18} />
            </button>
          </div>
        </section>
      </main>

      {selected && (
        <div className="overlay" onClick={() => setSelected(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h2>Variant Details</h2>
              <button onClick={() => setSelected(null)}><X size={20} /></button>
            </div>
            {Object.entries(selected).map(([key, value]) => (
              <div className="detail" key={key}>
                <b>{key}</b><span>{value || "-"}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
