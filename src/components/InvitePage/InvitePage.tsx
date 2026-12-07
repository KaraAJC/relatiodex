import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useRecoilState } from "recoil";

import Smorgasbord from "../Smorgasbord/Smorgasbord";
import ExportAsImageButton from "../ExportAsImageButton/ExportAsImageButton";
import flavoursState from "../../states/flavours.atom";
import { buildHierarchicalNodes, cycleFlavourState, fetchDefaultFlavours } from "../../helpers";
import { applySharedStates, decodeBoard, SharedBoard } from "../../share";
import hierarchicalFlavoursState from "../../states/hierarchicalFlavours.selector";
import { useRecoilValue } from "recoil";

const INVITEE_STORAGE_KEY = "inviteeFlavours";

const InvitePage = ({ data } : { data: string | null }) : JSX.Element => {
  const { t } = useTranslation();

  const [flavours, setFlavours] = useRecoilState(flavoursState);
  const hierarchicalFlavours = useRecoilValue(hierarchicalFlavoursState);

  const [shared, setShared] = useState<SharedBoard | null>(null);
  const [linkBroken, setLinkBroken] = useState<boolean>(false);
  const [comparing, setComparing] = useState<boolean>(false);
  const [loaded, setLoaded] = useState<boolean>(false);

  useEffect(() => {
    if (data) {
      try {
        setShared(decodeBoard(data));
      } catch (e) {
        setLinkBroken(true);
      }
    } else {
      setLinkBroken(true);
    }
  }, [ data ]);

  // The invitee builds their own board without seeing the owner's: start from
  // a fresh all-NO tree, or restore their own work in progress.
  useEffect(() => {
    let cancelled = false;
    const stored = typeof localStorage !== "undefined" ? localStorage.getItem(INVITEE_STORAGE_KEY) : null;
    if (stored) {
      try {
        setFlavours(JSON.parse(stored));
        setLoaded(true);
        return;
      } catch (e) {
        // fall through to fresh defaults
      }
    }
    fetchDefaultFlavours().then((fresh) => {
      if (!cancelled) {
        setFlavours(fresh);
        setLoaded(true);
      }
    });
    return () : void => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!loaded || flavours.length === 0) { return; }
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(INVITEE_STORAGE_KEY, JSON.stringify(flavours));
    }
  }, [ flavours, loaded ]);

  const handleElementClick = (uuid: string) : void => {
    setFlavours(cycleFlavourState(flavours, hierarchicalFlavours, uuid));
  }

  if (linkBroken) {
    return (
      <section className="section">
        <div className="container content has-text-centered">
          <h1 className="title">{t("invite.title")}</h1>
          <p>{t("invite.missing")}</p>
        </div>
      </section>
    );
  }

  // The owner's board, rebuilt from the share link's data as a static sunburst.
  const ownerNodes = shared && flavours.length > 0
    ? buildHierarchicalNodes(applySharedStates(flavours, shared))
    : [];

  return (
    <section className="section">
      <div className="container content">
        <h1 className="title">{t("invite.title")}</h1>
        {shared?.meta?.name && <h2 className="subtitle">{shared.meta.name}</h2>}
        <p>{comparing ? t("invite.comparing_help") : t("invite.building_help")}</p>
      </div>
      <div className="container content has-text-centered">
        <div className="buttons has-addons is-centered">
          <ExportAsImageButton boardMeta={shared?.meta || { name: "", startDate: "", endDate: "" }}></ExportAsImageButton>
          <button className="button is-link" onClick={() : void => { setComparing(!comparing); }}>
            {comparing ? t("invite.build_again") : t("invite.compare")}
          </button>
        </div>
      </div>
      {comparing ? (
        <div className="container content">
          <div className="columns is-centered">
            <div className="column has-text-centered">
              <h3 className="title is-5">{t("invite.yours")}</h3>
              <Smorgasbord onElementClick={handleElementClick}></Smorgasbord>
            </div>
            <div className="column has-text-centered">
              <h3 className="title is-5">{t("invite.theirs")}</h3>
              <Smorgasbord onElementClick={() : void => {}} nodes={ownerNodes}></Smorgasbord>
            </div>
          </div>
        </div>
      ) : (
        <div className="container content has-text-centered">
          <Smorgasbord onElementClick={handleElementClick}></Smorgasbord>
        </div>
      )}
      <section className="section">
        <div className="container content has-text-centered">
          <p className="help">{t("invite.local_only")}</p>
        </div>
      </section>
    </section>
  );
}

export default InvitePage;
