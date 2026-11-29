"use client";

import { useState } from "react";
import useSWR from "swr";
import { Plus } from "lucide-react";
import { appel, dateHeure, gnf, lire } from "@/lib/portail-client";
import {
  LIBELLE_COMMANDE,
  type CodeRemis,
  type Commande,
  type Compte,
  type JournalEntree,
  type Station,
} from "@/lib/portail-types";
import {
  Bouton,
  Carte,
  Champ,
  CodeRemisDialog,
  Erreur,
  MotDePasseForm,
  Onglets,
  Pastille,
  Selection,
  Vide,
} from "./ui";

type Vue = { stations: Station[]; agents: Compte[]; commandes: Commande[] };
type Onglet = "stations" | "agents" | "commandes" | "journal" | "compte";

export function TotalVue() {
  const { data, error, mutate, isLoading } = useSWR<Vue>(
    "/api/portail/total",
    lire,
    { refreshInterval: 30000 },
  );
  const [onglet, setOnglet] = useState<Onglet>("stations");
  const [code, setCode] = useState<CodeRemis | null>(null);

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-3 gap-3">
        <Indicateur
          label="Stations"
          valeur={data?.stations.filter((s) => s.active).length}
        />
        <Indicateur
          label="Agents actifs"
          valeur={data?.agents.filter((a) => a.statut === "actif").length}
        />
        <Indicateur
          label="Commandes en cours"
          valeur={
            data?.commandes.filter(
              (c) => !["remise", "annulee"].includes(c.statut),
            ).length
          }
        />
      </div>
      <Onglets
        valeur={onglet}
        onChange={setOnglet}
        options={[
          { id: "stations", label: "Stations" },
          { id: "agents", label: "Agents" },
          { id: "commandes", label: "Boutique" },
          { id: "journal", label: "Journal" },
          { id: "compte", label: "Mon compte" },
        ]}
      />
      {error && <Erreur message={error.message} />}
      {isLoading && <Vide>Chargement…</Vide>}
      {data && onglet === "stations" && (
        <Stations data={data} recharger={mutate} />
      )}
      {data && onglet === "agents" && (
        <Agents data={data} recharger={mutate} afficherCode={setCode} />
      )}
      {data && onglet === "commandes" && <Commandes data={data} />}
      {onglet === "journal" && <Journal />}
      {onglet === "compte" && (
        <Carte>
          <MotDePasseForm />
        </Carte>
      )}
      <CodeRemisDialog code={code} onClose={() => setCode(null)} />
    </div>
  );
}

function Indicateur({ label, valeur }: { label: string; valeur?: number }) {
  return (
    <div className="flex flex-col gap-1 rounded-2xl bg-card p-3 ring-1 ring-border lg:p-5">
      <span className="text-2xl font-bold text-foreground lg:text-4xl">
        {valeur ?? "–"}
      </span>
      <span className="text-xs leading-snug text-muted-foreground lg:text-sm">
        {label}
      </span>
    </div>
  );
}

function useAction() {
  const [charge, setCharge] = useState<string | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  async function lancer(cle: string, fn: () => Promise<unknown>) {
    setCharge(cle);
    setErreur(null);
    try {
      await fn();
    } catch (e) {
      setErreur((e as Error).message);
    } finally {
      setCharge(null);
    }
  }
  return { charge, erreur, lancer };
}

function Carburant({ nom, ok }: { nom: string; ok: boolean }) {
  return (
    <Pastille
      ton={ok ? "ok" : "alerte"}
    >{`${nom} ${ok ? "disponible" : "rupture"}`}</Pastille>
  );
}

function Stations({ data, recharger }: { data: Vue; recharger: () => void }) {
  const { charge, erreur, lancer } = useAction();
  const [ouvert, setOuvert] = useState(false);

  return (
    <div className="flex flex-col gap-3">
      <Erreur message={erreur} />
      {ouvert ? (
        <Carte className="md:max-w-xl">
          <form
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              const f = Object.fromEntries(new FormData(e.currentTarget));
              lancer("creer", async () => {
                await appel("/api/portail/total/stations", "POST", f);
                setOuvert(false);
                recharger();
              });
            }}
          >
            <h2 className="font-semibold text-foreground">Nouvelle station</h2>
            <Champ
              label="Nom"
              name="nom"
              placeholder="Total Kaloum Centre"
              required
            />
            <Champ
              label="Quartier"
              name="quartier"
              placeholder="Kaloum"
              required
            />
            <Champ label="Adresse (facultatif)" name="adresse" />
            <div className="flex gap-2">
              <Bouton
                type="button"
                variante="secondaire"
                className="flex-1"
                onClick={() => setOuvert(false)}
              >
                Annuler
              </Bouton>
              <Bouton
                type="submit"
                className="flex-1"
                charge={charge === "creer"}
              >
                Créer
              </Bouton>
            </div>
          </form>
        </Carte>
      ) : (
        <Bouton
          variante="secondaire"
          onClick={() => setOuvert(true)}
          className="md:self-start"
        >
          <Plus className="size-4" aria-hidden />
          Ajouter une station
        </Bouton>
      )}
      {data.stations.length === 0 && (
        <Vide>Aucune station pour le moment.</Vide>
      )}
      <div className="grid gap-3 md:grid-cols-2 md:gap-4 xl:grid-cols-3">
        {data.stations.map((s) => (
          <Carte key={s.id} className="flex flex-col gap-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 flex-col">
                <span className="font-semibold text-foreground">{s.nom}</span>
                <span className="text-sm text-muted-foreground">
                  {s.quartier} ·{" "}
                  {
                    data.agents.filter(
                      (a) => a.stationId === s.id && a.statut !== "suspendu",
                    ).length
                  }{" "}
                  agent(s)
                </span>
              </div>
              {!s.active && <Pastille ton="neutre">Désactivée</Pastille>}
            </div>
            <div className="flex flex-wrap gap-2">
              <Carburant nom="Essence" ok={s.essence} />
              <Carburant nom="Gasoil" ok={s.gasoil} />
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-muted-foreground">
                {s.majLe
                  ? `Mis à jour ${dateHeure(s.majLe)} par ${s.majPar}`
                  : "Jamais mise à jour"}
              </span>
              <Bouton
                variante={s.active ? "danger" : "secondaire"}
                charge={charge === s.id}
                onClick={() =>
                  lancer(s.id, async () => {
                    await appel(
                      `/api/portail/total/stations/${s.id}`,
                      "PATCH",
                      { active: !s.active },
                    );
                    recharger();
                  })
                }
              >
                {s.active ? "Désactiver" : "Réactiver"}
              </Bouton>
            </div>
          </Carte>
        ))}
      </div>
    </div>
  );
}

const STATUT_COMPTE = {
  actif: { ton: "ok", label: "Actif" },
  invite: { ton: "info", label: "En attente d’activation" },
  suspendu: { ton: "alerte", label: "Suspendu" },
} as const;

function Agents({
  data,
  recharger,
  afficherCode,
}: {
  data: Vue;
  recharger: () => void;
  afficherCode: (c: CodeRemis) => void;
}) {
  const { charge, erreur, lancer } = useAction();
  const [ouvert, setOuvert] = useState(false);
  const stationsActives = data.stations.filter((s) => s.active);
  const nomStation = (id: string | null) =>
    data.stations.find((s) => s.id === id)?.nom ?? "—";

  const action = (a: Compte, corps: Record<string, unknown>) =>
    lancer(`${a.id}-${corps.action}`, async () => {
      const r = await appel<{ code: CodeRemis | null }>(
        `/api/portail/total/agents/${a.id}`,
        "PATCH",
        corps,
      );
      if (r.code) afficherCode(r.code);
      recharger();
    });

  return (
    <div className="flex flex-col gap-3">
      <Erreur message={erreur} />
      {ouvert ? (
        <Carte className="md:max-w-xl">
          <form
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              const f = Object.fromEntries(new FormData(e.currentTarget));
              lancer("creer", async () => {
                const r = await appel<{ code: CodeRemis }>(
                  "/api/portail/total/agents",
                  "POST",
                  f,
                );
                setOuvert(false);
                afficherCode(r.code);
                recharger();
              });
            }}
          >
            <h2 className="font-semibold text-foreground">Nouvel agent</h2>
            <div className="grid grid-cols-2 gap-3">
              <Champ label="Prénom" name="prenom" autoComplete="off" required />
              <Champ label="Nom" name="nom" autoComplete="off" required />
            </div>
            <Champ
              label="Téléphone"
              name="telephone"
              type="tel"
              inputMode="tel"
              placeholder="+224 6XX XX XX XX"
              required
            />
            <Champ label="E-mail (facultatif)" name="email" type="email" />
            <Selection
              label="Station"
              name="stationId"
              required
              defaultValue=""
            >
              <option value="" disabled>
                Choisir une station
              </option>
              {stationsActives.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nom}
                </option>
              ))}
            </Selection>
            <div className="flex gap-2">
              <Bouton
                type="button"
                variante="secondaire"
                className="flex-1"
                onClick={() => setOuvert(false)}
              >
                Annuler
              </Bouton>
              <Bouton
                type="submit"
                className="flex-1"
                charge={charge === "creer"}
              >
                Créer l&apos;agent
              </Bouton>
            </div>
          </form>
        </Carte>
      ) : (
        <Bouton
          variante="secondaire"
          onClick={() => setOuvert(true)}
          disabled={stationsActives.length === 0}
          className="md:self-start"
        >
          <Plus className="size-4" aria-hidden />
          Ajouter un agent
        </Bouton>
      )}
      {data.agents.length === 0 && <Vide>Aucun agent pour le moment.</Vide>}
      <div className="grid gap-3 md:grid-cols-2 md:gap-4 xl:grid-cols-3">
        {data.agents.map((a) => (
          <Carte key={a.id} className="flex flex-col gap-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 flex-col">
                <span className="font-semibold text-foreground">{`${a.prenom} ${a.nom}`}</span>
                <span className="font-mono text-sm text-muted-foreground">
                  {a.identifiant}
                </span>
              </div>
              <Pastille ton={STATUT_COMPTE[a.statut].ton}>
                {STATUT_COMPTE[a.statut].label}
              </Pastille>
            </div>
            <dl className="grid grid-cols-2 gap-2 text-sm">
              <div>
                <dt className="text-muted-foreground">Station</dt>
                <dd className="text-foreground">{nomStation(a.stationId)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Dernière connexion</dt>
                <dd className="text-foreground">
                  {dateHeure(a.derniereConnexion)}
                </dd>
              </div>
            </dl>
            <Selection
              label="Affecter à"
              value={a.stationId ?? ""}
              onChange={(e) =>
                action(a, { action: "affecter", stationId: e.target.value })
              }
              disabled={charge !== null}
            >
              {stationsActives.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nom}
                </option>
              ))}
            </Selection>
            <div className="grid grid-cols-2 gap-2">
              <Bouton
                variante="secondaire"
                charge={charge === `${a.id}-nouveau-code`}
                onClick={() => action(a, { action: "nouveau-code" })}
              >
                {a.statut === "invite"
                  ? "Nouveau code"
                  : "Code de récupération"}
              </Bouton>
              {a.statut === "suspendu" ? (
                <Bouton
                  variante="secondaire"
                  charge={charge === `${a.id}-reactiver`}
                  onClick={() => action(a, { action: "reactiver" })}
                >
                  Réactiver
                </Bouton>
              ) : (
                <Bouton
                  variante="danger"
                  charge={charge === `${a.id}-suspendre`}
                  onClick={() => action(a, { action: "suspendre" })}
                >
                  Suspendre
                </Bouton>
              )}
            </div>
          </Carte>
        ))}
      </div>
    </div>
  );
}

function tonCommande(s: Commande["statut"]) {
  if (s === "remise") return "ok" as const;
  if (s === "annulee") return "neutre" as const;
  if (s === "nouvelle") return "alerte" as const;
  return "info" as const;
}

function Commandes({ data }: { data: Vue }) {
  const nomStation = (id: string) =>
    data.stations.find((s) => s.id === id)?.nom ?? id;
  if (data.commandes.length === 0)
    return <Vide>Aucune commande Boutique Total.</Vide>;
  return (
    <div className="grid gap-3 md:grid-cols-2 md:gap-4 xl:grid-cols-3">
      {data.commandes.map((c) => (
        <Carte key={c.id} className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-3">
            <span className="font-mono text-sm font-semibold text-foreground">
              {c.reference}
            </span>
            <Pastille ton={tonCommande(c.statut)}>
              {LIBELLE_COMMANDE[c.statut]}
            </Pastille>
          </div>
          <p className="text-sm leading-relaxed text-foreground">
            {c.articles}
          </p>
          <div className="flex items-center justify-between gap-3 text-sm text-muted-foreground">
            <span className="truncate">{`${c.client} · ${nomStation(c.stationId)}`}</span>
            <span className="shrink-0 font-semibold text-foreground">
              {gnf(c.montantGnf)}
            </span>
          </div>
        </Carte>
      ))}
    </div>
  );
}

export function ListeJournal({ entrees }: { entrees: JournalEntree[] }) {
  if (entrees.length === 0) return <Vide>Aucune opération enregistrée.</Vide>;
  return (
    <ol className="flex flex-col rounded-2xl border border-border bg-card">
      {entrees.map((j) => (
        <li
          key={j.id}
          className="flex flex-col gap-0.5 border-b border-border px-4 py-3 last:border-b-0"
        >
          <span className="text-sm font-medium text-foreground">
            {j.action}
          </span>
          <span className="text-xs text-muted-foreground">{`${j.acteur} · ${j.cible} · ${dateHeure(j.creeLe)}`}</span>
        </li>
      ))}
    </ol>
  );
}

function Journal() {
  const { data, error } = useSWR<{ journal: JournalEntree[] }>(
    "/api/portail/total/journal",
    lire,
    { refreshInterval: 30000 },
  );
  if (error) return <Erreur message={error.message} />;
  if (!data) return <Vide>Chargement…</Vide>;
  return <ListeJournal entrees={data.journal} />;
}
