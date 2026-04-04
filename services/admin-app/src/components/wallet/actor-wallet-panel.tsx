"use client";

import React, { useMemo, useState } from "react";
import { useCustom, useCustomMutation } from "@refinedev/core";
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  Clock3,
  ShieldCheck,
  Smartphone,
  Wallet,
} from "lucide-react";

type WalletSummary = {
  ownerType: string;
  ownerId: string;
  currency: string;
  availableBalance: number;
  pendingBalance: number;
  updatedAt: string;
};

type WalletTransaction = {
  id: string;
  direction: "IN" | "OUT";
  amount: number;
  type: string;
  status: "pending" | "completed" | "failed" | "cancelled";
  label: string;
  balanceAfter: number;
  referenceType: string;
  referenceId: string;
  fromWalletId?: string | null;
  toWalletId?: string | null;
  metadata: Record<string, unknown>;
  occurredAt: string;
};

type TransactionsResponse = {
  items: WalletTransaction[];
  limit: number;
  offset: number;
  total: number;
};

type CashoutResponse = {
  id: string;
  reference: string;
  amount: number;
  feeAmount: number;
  totalDebitAmount: number;
  status: string;
};

type ActorWalletPanelProps = {
  title: string;
  subtitle: string;
  walletUrl: string;
  transactionsUrl: string;
  cashoutUrl: string;
  emptyMessage: string;
  cashoutDescriptionPlaceholder: string;
  enabled?: boolean;
  expectedOwnerType?: string;
};

function formatFcfaFromCents(amountInCents: number): string {
  return (amountInCents / 100).toLocaleString("fr-FR");
}

export function ActorWalletPanel({
  title,
  subtitle,
  walletUrl,
  transactionsUrl,
  cashoutUrl,
  emptyMessage,
  cashoutDescriptionPlaceholder,
  enabled = true,
  expectedOwnerType,
}: ActorWalletPanelProps) {
  const [activeTab, setActiveTab] = useState<"transactions" | "cashout">("transactions");
  const [amount, setAmount] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [cashoutMethod, setCashoutMethod] = useState<"" | "orange_money" | "mtn_momo">("");
  const [description, setDescription] = useState("");

  const { result: walletResult, query: walletQuery } = useCustom<WalletSummary>({
    url: walletUrl,
    method: "get",
    queryOptions: { enabled },
  });
  const { result: transactionsResult, query: transactionsQuery } = useCustom<TransactionsResponse>({
    url: `${transactionsUrl}?limit=20&offset=0`,
    method: "get",
    queryOptions: { enabled },
  });
  const { mutate: createCashout, mutation: cashoutMutationState } = useCustomMutation();

  const wallet = walletResult.data as WalletSummary | undefined;
  const transactions = useMemo(
    () => (Array.isArray(transactionsResult.data?.items) ? transactionsResult.data.items : []),
    [transactionsResult.data],
  );
  const canRequestCashout = !wallet || !expectedOwnerType || wallet.ownerType === expectedOwnerType;

  const isLoading = walletQuery.isLoading || transactionsQuery.isLoading;
  const isSubmitting = cashoutMutationState.isPending;

  const submitCashout = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const amountValue = Number(amount);
    if (!Number.isFinite(amountValue) || amountValue <= 0) {
      window.alert("Le montant du retrait doit être supérieur à 0.");
      return;
    }

    if (!phoneNumber.trim()) {
      window.alert("Le numéro Mobile Money est requis.");
      return;
    }

    createCashout(
      {
        url: cashoutUrl,
        method: "post",
        values: {
          amount: Math.round(amountValue * 100),
          phoneNumber: phoneNumber.trim(),
          cashoutMethod: cashoutMethod || undefined,
          description: description.trim() || undefined,
        },
      },
      {
        onSuccess: (response) => {
          const payload = response?.data as CashoutResponse | undefined;
          window.alert(
            payload?.reference
              ? `Retrait enregistré: ${payload.reference}`
              : "Retrait enregistré avec succès.",
          );
          setAmount("");
          setPhoneNumber("");
          setCashoutMethod("");
          setDescription("");
          void walletQuery.refetch();
          void transactionsQuery.refetch();
        },
        onError: (error) => {
          const message =
            (error as { response?: { data?: { message?: string } } })?.response?.data?.message ??
            "Impossible d'enregistrer le retrait.";
          window.alert(message);
        },
      },
    );
  };

  if (!enabled) {
    return (
      <div className="rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="p-8">
          <h1 className="text-2xl font-semibold text-slate-950">{title}</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">{subtitle}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-[2rem] border border-base-300 bg-gradient-to-br from-base-200 via-base-100 to-base-200 p-6 text-base-content shadow-sm">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start gap-4">
            <div className="rounded-2xl bg-primary p-3 text-primary-content shadow-sm">
              <Wallet size={28} />
            </div>
            <div>
              <div className="mb-2 inline-flex items-center rounded-full border border-base-300 bg-base-100 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-base-content/70 shadow-sm">
                Espace portefeuille
              </div>
              <h1 className="text-2xl font-semibold tracking-tight text-base-content">{title}</h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-base-content/70">{subtitle}</p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-base-300 bg-base-100 px-4 py-3 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.18em] text-base-content/60">
                <ShieldCheck size={14} />
                Solde disponible
              </div>
              <div className="mt-2 text-2xl font-semibold text-base-content">
                {formatFcfaFromCents(wallet?.availableBalance ?? 0)} FCFA
              </div>
            </div>
            <div className="rounded-2xl border border-base-300 bg-base-100 px-4 py-3 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.18em] text-base-content/60">
                <Clock3 size={14} />
                En attente
              </div>
              <div className="mt-2 text-2xl font-semibold text-base-content">
                {formatFcfaFromCents(wallet?.pendingBalance ?? 0)} FCFA
              </div>
            </div>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="rounded-3xl border border-base-300 bg-base-100 p-8 shadow-sm">
          <span className="loading loading-spinner loading-md text-primary" />
        </div>
      ) : (
        <>
          <div className="rounded-3xl border border-base-300 bg-base-200 shadow-sm">
            <div className="border-b border-base-300 px-6 py-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                <div>
                  <h2 className="text-xl font-semibold tracking-tight text-base-content">
                    Activité du portefeuille
                  </h2>
                  <p className="mt-1 text-sm leading-6 text-base-content/70">
                    Consultez vos mouvements puis passez sur l’onglet retrait pour lancer un
                    décaissement Mobile Money.
                  </p>
                </div>
                <div className="rounded-2xl border border-base-300 bg-base-100 px-4 py-3 text-sm text-base-content/70">
                  <div className="font-medium text-base-content">
                    Dernière actualisation
                  </div>
                  <div className="mt-1">
                    {wallet?.updatedAt
                      ? new Date(wallet.updatedAt).toLocaleString("fr-FR")
                      : "Aucune mise à jour disponible"}
                  </div>
                </div>
              </div>

              <div className="mt-6 flex items-center gap-2 border-b border-base-300">
                <button
                  type="button"
                  className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
                    activeTab === "transactions"
                      ? "border-primary text-base-content"
                      : "border-transparent text-base-content/60 hover:text-base-content"
                  }`}
                  onClick={() => setActiveTab("transactions")}
                >
                  <ArrowDownLeft size={16} />
                  Transactions
                </button>
                <button
                  type="button"
                  className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
                    activeTab === "cashout"
                      ? "border-primary text-base-content"
                      : "border-transparent text-base-content/60 hover:text-base-content"
                  }`}
                  onClick={() => setActiveTab("cashout")}
                >
                  <Smartphone size={16} />
                  Retrait
                </button>
              </div>
            </div>

            <div className="p-6">
              {activeTab === "transactions" ? (
                <div>
                    <div className="mb-4 flex items-center justify-between gap-3">
                      <div>
                        <h3 className="text-lg font-semibold text-base-content">
                          Toutes les transactions
                        </h3>
                        <p className="mt-1 text-sm leading-6 text-base-content/70">
                          Les retraits validés apparaissent ici comme n’importe quel autre mouvement.
                        </p>
                      </div>
                      <span className="rounded-full border border-base-300 bg-base-100 px-3 py-1 text-xs font-medium text-base-content/70">
                        {transactionsResult.data?.total ?? transactions.length} mouvement(s)
                      </span>
                    </div>

                  {transactions.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-base-300 bg-base-100 p-6 text-sm leading-6 text-base-content/70">
                      {emptyMessage}
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="table text-base-content">
                        <thead>
                          <tr className="text-xs uppercase tracking-[0.16em] text-base-content/60">
                            <th>Type</th>
                            <th>Date</th>
                            <th>Référence</th>
                            <th className="text-right">Montant</th>
                          </tr>
                        </thead>
                        <tbody>
                          {transactions.map((transaction) => (
                            <tr key={transaction.id} className="hover:bg-base-100/70">
                              <td>
                                <div className="flex items-center gap-3">
                                  <span
                                    className={`rounded-full p-2 ${
                                      transaction.direction === "IN"
                                        ? "bg-emerald-100 text-emerald-700"
                                        : "bg-rose-100 text-rose-700"
                                    }`}
                                  >
                                    {transaction.direction === "IN" ? (
                                      <ArrowDownLeft size={14} />
                                    ) : (
                                      <ArrowUpRight size={14} />
                                    )}
                                  </span>
                                  <div>
                                    <div className="font-medium text-base-content">{transaction.label}</div>
                                    <div className="text-xs leading-5 text-base-content/60">
                                      {transaction.type} • {transaction.status} • solde après{" "}
                                      {formatFcfaFromCents(transaction.balanceAfter)} FCFA
                                    </div>
                                  </div>
                                </div>
                              </td>
                              <td className="text-sm text-base-content/70">
                                {new Date(transaction.occurredAt).toLocaleString("fr-FR")}
                              </td>
                              <td>
                                <div className="text-sm">
                                  <div className="font-medium text-base-content">
                                    {transaction.referenceType}
                                  </div>
                                  <div className="text-xs text-base-content/60">{transaction.referenceId}</div>
                                </div>
                              </td>
                              <td
                                className={`text-right font-semibold ${
                                  transaction.direction === "IN"
                                    ? "text-emerald-700"
                                    : "text-rose-700"
                                }`}
                              >
                                {transaction.direction === "IN" ? "+" : "-"}
                                {formatFcfaFromCents(transaction.amount)} FCFA
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              ) : (
                <div className="grid gap-6 xl:grid-cols-[minmax(0,0.9fr)_minmax(22rem,1.1fr)]">
                  <div className="rounded-3xl border border-base-300 bg-base-100 p-6 shadow-sm">
                    <h3 className="text-lg font-semibold text-base-content">Avant de confirmer</h3>
                    <div className="mt-4 space-y-4 text-sm leading-6 text-base-content/70">
                      <div className="rounded-2xl border border-base-300 bg-base-200 p-4">
                        Vérifiez d’abord votre solde disponible. Les montants encore en attente ne
                        peuvent pas être retirés.
                      </div>
                      <div className="rounded-2xl border border-base-300 bg-base-200 p-4">
                        Une fois la demande envoyée, son débit apparaîtra automatiquement dans
                        l’onglet <span className="font-medium text-base-content">Transactions</span>.
                      </div>
                      <div className="rounded-2xl border border-base-300 bg-base-200 p-4">
                        Choisissez la méthode automatiquement ou forcez l’opérateur si le numéro
                        utilisé ne doit pas être détecté.
                      </div>
                    </div>
                  </div>

                  <div className="rounded-3xl border border-base-300 bg-base-100 shadow-sm">
                    <div className="border-b border-base-300 px-6 py-5">
                      <div className="flex items-start gap-3">
                        <div className="rounded-2xl bg-primary/12 p-3 text-primary">
                          <Smartphone size={20} />
                        </div>
                        <div>
                          <h3 className="text-lg font-semibold tracking-tight text-base-content">
                            Nouveau retrait
                          </h3>
                          <p className="mt-1 text-sm leading-6 text-base-content/70">
                            Préparez votre demande de décaissement Mobile Money.
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="p-6">
                      {canRequestCashout ? (
                        <form className="flex flex-col gap-5" onSubmit={submitCashout}>
                          <div className="rounded-2xl border border-base-300 bg-base-200 p-4">
                            <div className="text-xs font-semibold uppercase tracking-[0.18em] text-base-content/60">
                              Solde disponible
                            </div>
                            <div className="mt-2 text-2xl font-semibold tracking-tight text-base-content">
                              {formatFcfaFromCents(wallet?.availableBalance ?? 0)} FCFA
                            </div>
                          </div>

                          <label className="flex flex-col gap-2">
                            <span className="text-sm font-medium text-base-content">Montant en FCFA</span>
                            <span className="text-xs leading-5 text-base-content/60">
                              Indiquez le montant net à transférer vers votre compte Mobile Money.
                            </span>
                            <input
                              className="input input-bordered h-12 w-full border-base-300 bg-base-100 text-base-content placeholder:text-base-content/40"
                              min="1"
                              step="1"
                              type="number"
                              value={amount}
                              onChange={(event) => setAmount(event.target.value)}
                            />
                          </label>

                          <label className="flex flex-col gap-2">
                            <span className="text-sm font-medium text-base-content">
                              Numéro Mobile Money
                            </span>
                            <span className="text-xs leading-5 text-base-content/60">
                              Utilisez un numéro actif au format local, sans espace.
                            </span>
                            <input
                              className="input input-bordered h-12 w-full border-base-300 bg-base-100 text-base-content placeholder:text-base-content/40"
                              maxLength={15}
                              placeholder="655123456"
                              type="text"
                              value={phoneNumber}
                              onChange={(event) => setPhoneNumber(event.target.value)}
                            />
                          </label>

                          <label className="flex flex-col gap-2">
                            <span className="text-sm font-medium text-base-content">Méthode</span>
                            <span className="text-xs leading-5 text-base-content/60">
                              Laissez la détection automatique si le numéro suffit à identifier
                              l’opérateur.
                            </span>
                            <select
                              className="select select-bordered h-12 w-full border-base-300 bg-base-100 text-base-content"
                              value={cashoutMethod}
                              onChange={(event) =>
                                setCashoutMethod(
                                  event.target.value as "" | "orange_money" | "mtn_momo",
                                )
                              }
                            >
                              <option value="">Détection automatique</option>
                              <option value="orange_money">Orange Money</option>
                              <option value="mtn_momo">MTN MoMo</option>
                            </select>
                          </label>

                          <label className="flex flex-col gap-2">
                            <span className="text-sm font-medium text-base-content">Libellé</span>
                            <span className="text-xs leading-5 text-base-content/60">
                              Ajoutez un repère interne pour retrouver plus facilement cette demande.
                            </span>
                            <input
                              className="input input-bordered h-12 w-full border-base-300 bg-base-100 text-base-content placeholder:text-base-content/40"
                              maxLength={255}
                              placeholder={cashoutDescriptionPlaceholder}
                              type="text"
                              value={description}
                              onChange={(event) => setDescription(event.target.value)}
                            />
                          </label>

                          <button
                            className="btn btn-primary h-12 rounded-xl text-sm font-semibold"
                            disabled={isSubmitting}
                            type="submit"
                          >
                            {isSubmitting ? "Envoi..." : "Valider le retrait"}
                          </button>
                        </form>
                      ) : (
                        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
                          Les revenus de ce compte sont rattachés au portefeuille de l&apos;agence. Le retrait
                          doit donc être demandé depuis l&apos;espace agence.
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {(walletQuery.isError || transactionsQuery.isError) && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-amber-900 shadow-sm">
              <div className="flex items-start gap-3">
                <AlertCircle size={18} className="mt-0.5 shrink-0" />
                <span className="text-sm leading-6">
                  Certaines données portefeuille n&apos;ont pas pu être chargées. Rafraîchis la page
                  après avoir vérifié la session et les endpoints backend.
                </span>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
