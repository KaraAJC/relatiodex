import { Suspense, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useRecoilState, useRecoilValue } from "recoil";

import Flavour, { BoardMeta } from "../../interfaces";
import ImportMarkdownButton from "../ImportMarkdownButton/ImportMarkdownButton";
import ExportMarkdownButton from "../ExportMarkdownButton/ExportMarkdownButton";
import ExportAsImageButton from "../ExportAsImageButton/ExportAsImageButton";
import ResetButton from "../ResetButton/ResetButton";
import EditButton from "../EditButton/EditButton";
import EditModal from "../EditModal/EditModal";
import ResetConfirmationModal from "../ResetConfirmationModal/ResetConfirmationModal";
import Smorgasbord from "../Smorgasbord/Smorgasbord";
import LanguageLinks from "../LanguageLinks/LanguageLinks";
import flavoursState from "../../states/flavours.atom";
import hierarchicalFlavoursState from "../../states/hierarchicalFlavours.selector";
import { cycleFlavourState, fetchDefaultFlavours } from "../../helpers";
import { getBoard, updateBoard } from "../../airtable";
import { encodeBoard } from "../../share";

// A long unguessable token for the share link, generated in the browser.
const makeShareToken = () : string => {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes).map(b => b.toString(16).padStart(2, "0")).join("");
}

const BoardPage = ({ id } : { id: string }) : JSX.Element => {
  const { t } = useTranslation();

  const [flavours, setFlavours] = useRecoilState(flavoursState);
  const hierarchicalFlavours = useRecoilValue(hierarchicalFlavoursState);

  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [relationshipId, setRelationshipId] = useState<string | null>(null);
  const [shareToken, setShareToken] = useState<string | null>(null);
  const [status, setStatus] = useState<string>("Draft");
  const [boardMeta, setBoardMeta] = useState<BoardMeta>({ name: "", startDate: "", endDate: "" });
  const [saving, setSaving] = useState<boolean>(false);
  const [saved, setSaved] = useState<boolean>(false);
  const [sharing, setSharing] = useState<boolean>(false);
  const [inviteLink, setInviteLink] = useState<string | null>(null);

  const [resetConfirmationModalActive, setResetConfirmationModalActive] = useState<boolean>(false);
  const [editModalActive, setEditModalActive] = useState<boolean>(false);
  const [buttonsFloating, setButtonsFloating] = useState<boolean>(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    getBoard(id).then((record) => {
      if (cancelled) { return; }
      const fields = record.fields || {};
      setRelationshipId(fields.Relationship?.[0] || null);
      setShareToken(fields["Share token"] || null);
      setStatus(fields.Status || "Draft");
      setBoardMeta({
        name: fields["Board name"] || "",
        startDate: fields["Start date"] || "",
        endDate: fields["End date"] || ""
      });

      let boardFlavours : Flavour[] | null = null;
      if (fields["Board data"]) {
        try {
          boardFlavours = JSON.parse(fields["Board data"]).flavours;
        } catch (e) {
          boardFlavours = null;
        }
      }

      if (boardFlavours && boardFlavours.length > 0) {
        setFlavours(boardFlavours);
        setLoading(false);
      } else {
        fetchDefaultFlavours().then((fresh) => {
          if (!cancelled) {
            setFlavours(fresh);
            setLoading(false);
          }
        });
      }
    }).catch((e) => {
      if (!cancelled) {
        setLoadError(String(e.message || e));
        setLoading(false);
      }
    });
    return () : void => { cancelled = true; };
  }, [ id ]);

  const handleScroll = () : void => {
    let buttonPosition = document.getElementsByClassName("js-button-container-scrolltop")[0].getBoundingClientRect().top;
    if (buttonPosition < 30 && !buttonsFloating) {
      setButtonsFloating(true);
    } else if (buttonPosition >= 30 && buttonsFloating) {
      setButtonsFloating(false);
    }
  }

  useEffect(() => {
    window.addEventListener("scroll", handleScroll);
    return () : void => { window.removeEventListener("scroll", handleScroll); };
  });

  const resetFlavours = () : void => {
    fetchDefaultFlavours().then((fresh) => {
      setFlavours(fresh);
    });
  }

  const handleElementClick = (uuid: string) : void => {
    setFlavours(cycleFlavourState(flavours, hierarchicalFlavours, uuid));
  }

  const saveBoard = async () : Promise<void> => {
    setSaving(true);
    try {
      await updateBoard(id, {
        "Board name": boardMeta.name || "",
        "Start date": boardMeta.startDate || null,
        "End date": boardMeta.endDate || null,
        "Board data": JSON.stringify({ meta: boardMeta, flavours: flavours })
      });
      setSaved(true);
      setTimeout(() : void => { setSaved(false); }, 2000);
    } catch (e) {
      setLoadError(String(e.message || e));
    } finally {
      setSaving(false);
    }
  }

  const shareBoard = async () : Promise<void> => {
    if (sharing) { return; }
    setSharing(true);
    try {
      // Save the latest state first, so the link carries what is on screen.
      const token = shareToken || makeShareToken();
      await updateBoard(id, {
        "Share token": token,
        "Status": "Shared",
        "Board data": JSON.stringify({ meta: boardMeta, flavours: flavours })
      });
      setShareToken(token);
      setStatus("Shared");
      setInviteLink(`${window.location.origin}${window.location.pathname}#/invite/${token}?b=${encodeBoard(flavours, boardMeta)}`);
    } catch (e) {
      setLoadError(String(e.message || e));
    } finally {
      setSharing(false);
    }
  }

  if (loading) {
    return <section className="section"><div className="container content"><p>{t("home.loading")}</p></div></section>;
  }

  return (
    <Suspense fallback="loading">
      <section className="section">
        <div className="container content">
          <p>
            {relationshipId
              ? <a href={`#/relationship/${relationshipId}`}>← {t("board.back_to_relationship")}</a>
              : <a href="#/">← {t("nav.back_to_home")}</a>}
          </p>
          <h1 className="title">{boardMeta.name || t("board.name_placeholder")}</h1>
          {loadError && <p className="has-text-danger">{loadError}</p>}
        </div>
      </section>
      <section className="section">
        <div className="container content">
          <div className='js-button-container-scrolltop buttons-wrapper'>
            <div className={ buttonsFloating
              ? "buttons has-addons is-centered is-fixed"
              : "buttons has-addons is-centered"}>
              <ImportMarkdownButton></ImportMarkdownButton>
              <EditButton onClick={() : void => { setEditModalActive(!editModalActive); }}></EditButton>
              <button className="button is-primary" disabled={saving}
                onClick={() : void => { saveBoard(); }}><strong>{saved ? t("relationship.saved") : t("board.save")}</strong></button>
              <ExportMarkdownButton boardMeta={boardMeta}></ExportMarkdownButton>
              <button className="button is-primary" disabled={sharing}
                onClick={() : void => { shareBoard(); }}><strong>{t("board.share")}</strong></button>
              <ExportAsImageButton boardMeta={boardMeta}></ExportAsImageButton>
              <ResetButton onClick={() : void => { setResetConfirmationModalActive(true); }}></ResetButton>
            </div>
          </div>
        </div>
      </section>
      <ResetConfirmationModal
        isActive={resetConfirmationModalActive}
        onReset={() : void => { resetFlavours(); setResetConfirmationModalActive(false); }}
        onCancel={() : void => { setResetConfirmationModalActive(false); }}
      ></ResetConfirmationModal>
      <EditModal
        isActive={editModalActive}
        onClose={() : void => { setEditModalActive(!editModalActive); }}></EditModal>
      <section className="section">
        <div className="container content">
          <div className="board-meta field is-grouped is-grouped-multiline">
            <div className="field is-expanded">
              <label className="label" htmlFor="board-name">{t("board.name")}</label>
              <div className="control">
                <input
                  id="board-name"
                  className="input"
                  type="text"
                  placeholder={t("board.name_placeholder")}
                  value={boardMeta.name}
                  onChange={(e) : void => { setBoardMeta({ ...boardMeta, name: e.target.value }); }}></input>
              </div>
            </div>
            <div className="field">
              <label className="label" htmlFor="board-start-date">{t("board.start_date")}</label>
              <div className="control">
                <input
                  id="board-start-date"
                  className="input"
                  type="date"
                  value={boardMeta.startDate}
                  onChange={(e) : void => { setBoardMeta({ ...boardMeta, startDate: e.target.value }); }}></input>
              </div>
            </div>
            <div className="field">
              <label className="label" htmlFor="board-end-date">{t("board.end_date")}</label>
              <div className="control">
                <input
                  id="board-end-date"
                  className="input"
                  type="date"
                  value={boardMeta.endDate}
                  onChange={(e) : void => { setBoardMeta({ ...boardMeta, endDate: e.target.value }); }}></input>
              </div>
            </div>
          </div>
        </div>
      </section>
      <section className="section">
        <div className="container content has-text-centered">
          <Smorgasbord
            onElementClick={handleElementClick}></Smorgasbord>
        </div>
      </section>
      {(inviteLink || (status === "Shared" && !inviteLink)) && (
        <section className="section">
          <div className="container content">
            {status === "Shared" && !inviteLink && <p>{t("board.shared_status")}</p>}
            {inviteLink && (
              <div className="field">
                <label className="label">{t("board.share_link_label")}</label>
                <div className="control">
                  <textarea className="textarea" rows={3} readOnly value={inviteLink}
                    onFocus={(e) : void => { e.target.select(); }}></textarea>
                </div>
                <p className="help">{t("board.share_link_help")}</p>
              </div>
            )}
          </div>
        </section>
      )}
      <section className="section">
        <div className="container">
          <div className="content has-text-centered">
            <h2 id="what-is-this" className="title is-4">{t("faq.whats_this")}</h2>
            <p dangerouslySetInnerHTML={{__html: t("faq.whats_this_content")}}></p>
            <h2 className="title is-4">{t("faq.how_to_use")}</h2>
            <p>{t("faq.how_to_use_content_1")}</p>
            <p>{t("faq.how_to_use_content_2")}</p>
            <h2 className="title is-4">{t("faq.whats_ra")}</h2>
            <p dangerouslySetInnerHTML={{__html: t("faq.whats_ra_content")}}></p>
          </div>
        </div>
      </section>
      <footer className="footer">
        <div className="content">
          <h3>{t("header.title")}</h3>
          <LanguageLinks></LanguageLinks>
          <p dangerouslySetInnerHTML={{__html: t("footer.disclaimer")}}></p>
        </div>
      </footer>
    </Suspense>
  );
}

export default BoardPage;
