"use client";

import { useState } from "react";
import useSWR from "swr";
import { Fuel } from "lucide-react";
import { cn } from "@/lib/utils";
import { appel, dateHeure, gnf, lire } from "@/lib/portail-client";
import {
  LIBELLE_COMMANDE,
  SUITE_COMMANDE,
  type Commande,
  type Compte,
  type JournalEntree,
  type Station,
} from "@/lib/portail-types";
import {
  Bouton,
  Carte,
  Erreur,
  MotDePasseForm,
  Onglets,
  Pastille,
  Vide,
} from "./ui";
import { ListeJournal } from "./total-vue";

type Vue = {
  agent: Compte;
  station: Station;
  commandes: Commande[];
  historique: JournalEntree[];
};
type Onglet = "carburant" | "commandes" | "historique" | "compte";

export function AgentVue() {
  const { data, error, mutate, isLoading } = useSWR<Vue>(
    "/api/portail/agent",
    lire,
    { refreshInterval: 15000 },
  );
  const [onglet, setOnglet] = useState<Onglet>("carburant");
  const enCours =
    data?.commandes.filter((c) => SUITE_COMMANDE[c.statut].length > 0).length ??
    0;

  return (
    <div className="flex flex-col gap-5">
      {data && (
        <div className="flex flex-col gap-1">
          <h1 className="text-balance text-2xl font-bold text-foreground">
            {data.station.nom}
          </h1>
          <p className="text-sm text-muted-foreground">
            {data.station.quartier}
          </p>
        </div>
      )}
      <Onglets
        valeur={onglet}
        onChange={setOnglet}
        options={[
          { id: "carburant", label: "Carburant" },
          {
            id: "commandes",
            label: enCours ? `Commandes (${enCours})` : "Commandes",
          },
          { id: "historique", label: "Historique" },
          { id: "compte", label: "Mon compte" },
        ]}
      />
      {error && <Erreur message={error.message} />}
      {isLoading && <Vide>Chargement…</Vide>}
      {data && onglet === "carburant" && (
        <CarburantPanneau station={data.station} recharger={mutate} />
      )}
      {data && onglet === "commandes" && (
        <CommandesPanneau commandes={data.commandes} recharger={mutate} />
      )}
      {data && onglet === "historique" && (
        <ListeJournal entrees={data.historique} />
      )}
      {onglet === "compte" && (
        <Carte>
          <MotDePasseForm />
        </Carte>
      )}
    </div>
  );
}

function CarburantPanneau({
  station,
  recharger,
}: {
  station: Station;
  recharger: () => void;
}) {
  const [charge, setCharge] = useState<string | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  async function basculer(
    carburant: "essence" | "gasoil",
    disponible: boolean,
  ) {
    setCharge(carburant);
    setErreur(null);
    try {
      await appel("/api/portail/agent/carburant", "POST", {
        carburant,
        disponible,
      });
      recharger();
    } catch (e) {
      setErreur((e as Error).message);
    } finally {
      setCharge(null);
    }
  }

  if (!station.active)
    return (
      <Erreur message="Votre station est désactivée. Contactez votre responsable Total." />
    );

  return (
    <div className="flex flex-col gap-4">
      <Erreur message={erreur} />
      <div className="grid gap-4 md:grid-cols-2">
        {(["essence", "gasoil"] as const).map((c) => {
          const dispo = station[c];
          return (
            <div
              key={c}
              className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-5"
            >
              <div className="flex items-center gap-3">
                <span
                  className={cn(
                    "grid size-12 place-items-center rounded-2xl",
                    dispo
                      ? "bg-fluide-soft text-fluide"
                      : "bg-dense-soft text-dense",
                  )}
                >
                  <Fuel className="size-6" aria-hidden />
                </span>
                <div className="flex flex-col">
                  <span className="text-lg font-bold text-foreground">
                    {c === "essence" ? "Essence" : "Gasoil"}
                  </span>
                  <span
                    className={cn(
                      "text-sm font-semibold",
                      dispo ? "text-fluide" : "text-dense",
                    )}
                  >
                    {dispo ? "Disponible" : "En rupture"}
                  </span>
                </div>
              </div>
              <div
                className="grid grid-cols-2 gap-2"
                role="group"
                aria-label={`Disponibilité ${c}`}
              >
                <button
                  onClick={() => !dispo && basculer(c, true)}
                  aria-pressed={dispo}
                  disabled={charge !== null}
                  className={cn(
                    "min-h-14 rounded-2xl text-base font-bold transition disabled:opacity-70",
                    dispo
                      ? "bg-fluide text-deep-foreground"
                      : "bg-muted text-muted-foreground",
                  )}
                >
                  Disponible
                </button>
                <button
                  onClick={() => dispo && basculer(c, false)}
                  aria-pressed={!dispo}
                  disabled={charge !== null}
                  className={cn(
                    "min-h-14 rounded-2xl text-base font-bold transition disabled:opacity-70",
                    !dispo
                      ? "bg-dense text-deep-foreground"
                      : "bg-muted text-muted-foreground",
                  )}
                >
                  Rupture
                </button>
              </div>
            </div>
          );
        })}
      </div>
      <p className="text-center text-sm text-muted-foreground">
        {station.majLe
          ? `Dernière mise à jour : ${dateHeure(station.majLe)} par ${station.majPar}`
          : "Aucune mise à jour pour le moment."}
      </p>
      <p className="text-center text-sm leading-relaxed text-muted-foreground">
        Les conducteurs Sila voient ce statut immédiatement.
      </p>
    </div>
  );
}

const ACTION: Partial<Record<Commande["statut"], string>> = {
  en_preparation: "Commencer la préparation",
  prete: "Marquer prête",
  remise: "Remise au client",
};

function CommandesPanneau({
  commandes,
  recharger,
}: {
  commandes: Commande[];
  recharger: () => void;
}) {
  const [charge, setCharge] = useState<string | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [voirTout, setVoirTout] = useState(false);
  const liste = voirTout
    ? commandes
    : commandes.filter((c) => SUITE_COMMANDE[c.statut].length > 0);

  async function changer(c: Commande, statut: Commande["statut"]) {
    if (
      statut === "annulee" &&
      !window.confirm(`Annuler la commande ${c.reference} ?`)
    )
      return;
    setCharge(`${c.id}-${statut}`);
    setErreur(null);
    try {
      await appel(`/api/portail/agent/commandes/${c.id}`, "PATCH", { statut });
      recharger();
    } catch (e) {
      setErreur((e as Error).message);
    } finally {
      setCharge(null);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <Erreur message={erreur} />
      <Bouton
        variante="fantome"
        onClick={() => setVoirTout((v) => !v)}
        className="self-start"
      >
        {voirTout
          ? "Commandes en cours uniquement"
          : "Voir toutes les commandes"}
      </Bouton>
      {liste.length === 0 && <Vide>Aucune commande en cours.</Vide>}
      <div className="grid gap-3 md:grid-cols-2 md:gap-4">
        {liste.map((c) => {
          const suivant = SUITE_COMMANDE[c.statut].find((s) => s !== "annulee");
          return (
            <Carte key={c.id} className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-3">
                <span className="font-mono text-sm font-semibold text-foreground">
                  {c.reference}
                </span>
                <Pastille
                  ton={
                    c.statut === "nouvelle"
                      ? "alerte"
                      : c.statut === "remise"
                        ? "ok"
                        : "info"
                  }
                >
                  {LIBELLE_COMMANDE[c.statut]}
                </Pastille>
              </div>
              <p className="text-sm leading-relaxed text-foreground">
                {c.articles}
              </p>
              <div className="flex items-center justify-between text-sm text-muted-foreground">
                <span>{`${c.client} · ${dateHeure(c.creeLe)}`}</span>
                <span className="font-semibold text-foreground">
                  {gnf(c.montantGnf)}
                </span>
              </div>
              {suivant && (
                <div className="flex gap-2">
                  <Bouton
                    variante="danger"
                    onClick={() => changer(c, "annulee")}
                    charge={charge === `${c.id}-annulee`}
                    disabled={charge !== null}
                  >
                    Annuler
                  </Bouton>
                  <Bouton
                    className="flex-1"
                    onClick={() => changer(c, suivant)}
                    charge={charge === `${c.id}-${suivant}`}
                    disabled={charge !== null}
                  >
                    {ACTION[suivant]}
                  </Bouton>
                </div>
              )}
            </Carte>
          );
        })}
      </div>
    </div>
  );
}
