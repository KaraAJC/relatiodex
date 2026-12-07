import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { AirtableRecord, createRelationship, hasToken, listRelationships, setToken, clearToken } from "../../airtable";
import { navigate } from "../../router";

const HomePage = () : JSX.Element => {
  const { t } = useTranslation();

  const [tokenInput, setTokenInput] = useState<string>("");
  const [tokenError, setTokenError] = useState<boolean>(false);
  const [relationships, setRelationships] = useState<AirtableRecord[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [newName, setNewName] = useState<string>("");
  const [creating, setCreating] = useState<boolean>(false);

  const connected = hasToken();

  useEffect(() => {
    if (!connected) {
      return;
    }

    let cancelled = false;
    listRelationships()
      .then((records) => { if (!cancelled) { setRelationships(records); } })
      .catch((e) => {
        if (!cancelled) {
          setLoadError(String(e.message || e));
          setRelationships([]);
        }
      });
    return () : void => { cancelled = true; };
  }, [ connected ]);

  const saveToken = async () : Promise<void> => {
    setTokenError(false);
    setToken(tokenInput);
    try {
      await listRelationships();
      // Reload so the page re-renders in its connected state.
      window.location.reload();
    } catch (e) {
      clearToken();
      setTokenError(true);
    }
  }

  const addRelationship = async () : Promise<void> => {
    if (!newName.trim() || creating) {
      return;
    }
    setCreating(true);
    try {
      const record = await createRelationship(newName.trim());
      navigate(`/relationship/${record.id}`);
    } catch (e) {
      setLoadError(String(e.message || e));
      setCreating(false);
    }
  }

  if (!connected) {
    return (
      <section className="section">
        <div className="container content" style={{ maxWidth: "640px", margin: "0 auto" }}>
          <h1 className="title">{t("home.token_title")}</h1>
          <p>{t("home.token_instructions")}</p>
          <div className="field">
            <div className="control">
              <input
                aria-label={t("home.token_placeholder")}
                className="input"
                type="password"
                placeholder={t("home.token_placeholder")}
                value={tokenInput}
                onChange={(e) : void => { setTokenInput(e.target.value); }}></input>
            </div>
          </div>
          {tokenError && <p className="has-text-danger">{t("home.token_wrong")}</p>}
          <div className="field">
            <div className="control">
              <button className="button is-primary" onClick={() : void => { saveToken(); }}>{t("home.token_save")}</button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="section">
      <div className="container content">
        <h1 className="title">RelatioDex</h1>

        {loadError && <p className="has-text-danger">{loadError}</p>}

        <h2 className="title is-3">{t("home.title")}</h2>

        {relationships === null
          ? <p>{t("home.loading")}</p>
          : <div className="list">
            {relationships.map((relationship) => (
              <a
                key={relationship.id}
                className="list-item"
                href={`#/relationship/${relationship.id}`}>
                {relationship.fields.Name || t("home.unnamed")}
              </a>
            ))}
            {relationships.length === 0 && <p>{t("home.empty")}</p>}
          </div>}

        <div className="field is-grouped">
          <div className="control is-expanded">
            <input
              aria-label={t("home.add_placeholder")}
              className="input"
              type="text"
              placeholder={t("home.add_placeholder")}
              value={newName}
              onChange={(e) : void => { setNewName(e.target.value); }}
              onKeyDown={(e) : void => { if (e.key === "Enter") { addRelationship(); } }}></input>
          </div>
          <div className="control">
            <button
              className="button is-primary"
              disabled={creating || !newName.trim()}
              onClick={() : void => { addRelationship(); }}>{t("home.add")}</button>
          </div>
        </div>
      </div>
    </section>
  );
}

export default HomePage;
