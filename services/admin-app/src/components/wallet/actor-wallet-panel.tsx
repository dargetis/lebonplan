"use client";

import React, { useMemo, useState } from "react";
import { useCustom, useCustomMutation } from "@refinedev/core";
import { AlertCircle, ArrowDownLeft, ArrowUpRight, Wallet } from "lucide-react";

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
      <div className="card bg-base-100 shadow-xl">
        <div className="card-body">
          <h1 className="card-title">{title}</h1>
          <p className="text-base-content/70">{subtitle}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start gap-3">
        <div className="rounded-2xl bg-primary/10 p-3 text-primary">
          <Wallet size={28} />
        </div>
        <div>
          <h1 className="text-2xl font-bold">{title}</h1>
          <p className="text-sm text-base-content/70">{subtitle}</p>
        </div>
      </div>

      {isLoading ? (
        <div className="card bg-base-100 shadow-xl">
          <div className="card-body">
            <span className="loading loading-spinner loading-md" />
          </div>
        </div>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="card bg-base-100 shadow-xl">
              <div className="card-body">
                <p className="text-sm uppercase tracking-wide text-base-content/60">Solde disponible</p>
                <p className="text-3xl font-semibold text-success">
                  {formatFcfaFromCents(wallet?.availableBalance ?? 0)} FCFA
                </p>
                <p className="text-sm text-base-content/70">
                  En attente: {formatFcfaFromCents(wallet?.pendingBalance ?? 0)} FCFA
                </p>
                <p className="text-sm text-base-content/60">
                  Dernière mise à jour{" "}
                  {wallet?.updatedAt
                    ? new Date(wallet.updatedAt).toLocaleString("fr-FR")
                    : "jamais"}
                </p>
              </div>
            </div>

            <div className="card bg-base-100 shadow-xl">
              <div className="card-body">
                <h2 className="card-title">Demander un retrait</h2>
                {canRequestCashout ? (
                  <form className="flex flex-col gap-3" onSubmit={submitCashout}>
                    <label className="form-control">
                      <span className="label-text">Montant en FCFA</span>
                      <input
                        className="input input-bordered"
                        min="1"
                        step="1"
                        type="number"
                        value={amount}
                        onChange={(event) => setAmount(event.target.value)}
                      />
                    </label>

                    <label className="form-control">
                      <span className="label-text">Numéro Mobile Money</span>
                      <input
                        className="input input-bordered"
                        maxLength={15}
                        placeholder="655123456"
                        type="text"
                        value={phoneNumber}
                        onChange={(event) => setPhoneNumber(event.target.value)}
                      />
                    </label>

                    <label className="form-control">
                      <span className="label-text">Méthode</span>
                      <select
                        className="select select-bordered"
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

                    <label className="form-control">
                      <span className="label-text">Libellé</span>
                      <input
                        className="input input-bordered"
                        maxLength={255}
                        placeholder={cashoutDescriptionPlaceholder}
                        type="text"
                        value={description}
                        onChange={(event) => setDescription(event.target.value)}
                      />
                    </label>

                    <button className="btn btn-primary" disabled={isSubmitting} type="submit">
                      {isSubmitting ? "Envoi..." : "Valider le retrait"}
                    </button>
                  </form>
                ) : (
                  <div className="rounded-xl border border-warning/30 bg-warning/10 p-4 text-sm text-base-content/80">
                    Les revenus de ce compte sont rattachés au portefeuille de l&apos;agence. Le retrait
                    doit donc être demandé depuis l&apos;espace agence.
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="card bg-base-100 shadow-xl">
            <div className="card-body">
              <div className="flex items-center justify-between gap-3">
                <h2 className="card-title">Historique des mouvements</h2>
                <span className="text-sm text-base-content/60">
                  {transactionsResult.data?.total ?? transactions.length} mouvement(s)
                </span>
              </div>

              {transactions.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-base-300 p-6 text-sm text-base-content/70">
                  {emptyMessage}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Type</th>
                        <th>Date</th>
                        <th>Référence</th>
                        <th className="text-right">Montant</th>
                      </tr>
                    </thead>
                    <tbody>
                      {transactions.map((transaction) => (
                        <tr key={transaction.id}>
                          <td>
                            <div className="flex items-center gap-2">
                              <span
                                className={`rounded-full p-1 ${
                                  transaction.direction === "IN"
                                    ? "bg-success/10 text-success"
                                    : "bg-error/10 text-error"
                                }`}
                              >
                                {transaction.direction === "IN" ? (
                                  <ArrowDownLeft size={14} />
                                ) : (
                                  <ArrowUpRight size={14} />
                                )}
                              </span>
                              <div>
                                <div className="font-medium">{transaction.label}</div>
                                <div className="text-xs text-base-content/60">
                                  {transaction.type} • {transaction.status} • solde après{" "}
                                  {formatFcfaFromCents(transaction.balanceAfter)} FCFA
                                </div>
                              </div>
                            </div>
                          </td>
                          <td>{new Date(transaction.occurredAt).toLocaleString("fr-FR")}</td>
                          <td>
                            <div className="text-sm">
                              <div>{transaction.referenceType}</div>
                              <div className="text-xs text-base-content/60">{transaction.referenceId}</div>
                            </div>
                          </td>
                          <td
                            className={`text-right font-semibold ${
                              transaction.direction === "IN" ? "text-success" : "text-error"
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
          </div>

          {(walletQuery.isError || transactionsQuery.isError) && (
            <div className="alert alert-warning">
              <AlertCircle size={18} />
              <span>
                Certaines données portefeuille n&apos;ont pas pu être chargées. Rafraîchis la page
                après avoir vérifié la session et les endpoints backend.
              </span>
            </div>
          )}
        </>
      )}
    </div>
  );
}
