import React, { useEffect, useMemo, useState } from 'react';
import { Briefcase, Edit3, FileSpreadsheet, Plus } from 'lucide-react';
import { useNavigate } from 'react-router';
import {
  ActionButton,
  ConfirmDialogState,
  ConfirmModal,
  CreateSheetModal,
  EditSheetModal,
  EmptyStateCard,
  FilterPills,
  ManagerSheetCard,
  PaymentTrackingModal,
  SheetDetailModal,
  ToastBanner,
} from '../../components';
import { useRound } from '../../context/RoundContext';
import { usePageSeo } from '../../hooks/usePageSeo';
import { ContributionSheet, SheetVisibility } from '../../types/round';

export const GroupAdminSheetsPage: React.FC = () => {
  const {
    state,
    currentUser,
    managedGroups,
    refreshUsers,
    refreshDomainData,
    createSheet,
    publishDraftSheet,
    updateSheet,
    closeSheet,
    deleteSheet,
  } = useRound();
  const navigate = useNavigate();

  usePageSeo({
    title: 'Fiches & Collectes · Admin de Groupe',
    description:
      'Créez et pilotez les fiches privées et publiques rattachées à vos groupes administrés sur Round.',
    canonicalPath: '/group-admin/sheets',
    noIndex: true,
  });

  useEffect(() => {
    if (!currentUser) return;
    void Promise.all([refreshUsers(), refreshDomainData()]);
  }, [currentUser?.id, refreshUsers, refreshDomainData]);

  const [visFilter, setVisFilter] = useState<'all' | SheetVisibility>('all');
  const [showSheetModal, setShowSheetModal] = useState(false);
  const [editingSheet, setEditingSheet] = useState<ContributionSheet | null>(
    null
  );
  const [trackingSheet, setTrackingSheet] = useState<ContributionSheet | null>(
    null
  );
  const [detailSheet, setDetailSheet] = useState<ContributionSheet | null>(
    null
  );
  const [confirmDialog, setConfirmDialog] =
    useState<ConfirmDialogState | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 4500);
  };

  const managedIds = useMemo(
    () => new Set(managedGroups.map((g) => g.id)),
    [managedGroups]
  );

  const myManagedSheets = useMemo(
    () =>
      state.sheets.filter((s) => {
        if (!managedIds.has(s.groupId)) return false;
        if (visFilter !== 'all' && s.visibility !== visFilter) return false;
        return true;
      }),
    [state.sheets, managedIds, visFilter]
  );

  if (!currentUser || managedGroups.length === 0) {
    return (
      <div className="max-w-md mx-auto mt-8">
        <EmptyStateCard
          icon={<Briefcase className="w-8 h-8" />}
          title="Aucun groupe administré"
          description="Vous devez être administrateur d’au moins un groupe pour créer et gérer des fiches de cotisation."
          actionLabel="Retour à l’Espace Membre"
          onAction={() => navigate('/member')}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6 pb-4 sm:pb-8">
      <ToastBanner message={feedback} onDismiss={() => setFeedback(null)} />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#202020]/50 dark:text-[#f5f5f7]/55">
            Admin de Groupe · Toutes les fiches rattachées à vos groupes
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#202020] dark:text-[#f5f5f7] mt-0.5">
            Fiches & Collectes
          </h1>
        </div>

        <ActionButton
          variant="primary"
          size="md"
          onClick={() => setShowSheetModal(true)}
        >
          <Plus className="w-4 h-4 text-[#c9f158] dark:text-[#141416]" />
          <span>Créer une fiche</span>
        </ActionButton>
      </div>

      <FilterPills
        value={visFilter}
        onChange={setVisFilter}
        options={[
          { id: 'all', label: `Toutes (${myManagedSheets.length})` },
          { id: 'private', label: 'Privées (Groupe)' },
          { id: 'public', label: 'Publiques (Validation Admin)' },
        ]}
      />

      {myManagedSheets.length === 0 ? (
        <EmptyStateCard
          icon={<FileSpreadsheet className="w-8 h-8" />}
          title="Aucune fiche de cotisation"
          description="Créez une fiche privée ou publique rattachée à l’un de vos groupes."
          actionLabel="Créer une fiche"
          onAction={() => setShowSheetModal(true)}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
          {myManagedSheets.map((sheet) => (
            <ManagerSheetCard
              key={sheet.id}
              sheet={sheet}
              wallet={state.wallets[sheet.id]}
              groupName={
                state.groups.find((g) => g.id === sheet.groupId)?.name ??
                sheet.groupName
              }
              onSelect={setDetailSheet}
              onTrackPayments={setTrackingSheet}
              onEdit={setEditingSheet}
              onPublish={async (s) => {
                const res = await publishDraftSheet(s.id);
                showToast(
                  res.ok
                    ? s.visibility === 'public'
                      ? 'Fiche soumise au Super Administrateur.'
                      : 'Fiche publiée.'
                    : (res.error ?? 'Erreur.')
                );
              }}
              onClose={(s) =>
                setConfirmDialog({
                  title: `Clôturer « ${s.title} » ?`,
                  description:
                    'Aucun nouveau paiement ne sera accepté après clôture.',
                  confirmLabel: 'Clôturer',
                  tone: 'warning',
                  onConfirm: async () => {
                    const res = await closeSheet(s.id);
                    showToast(
                      res.ok ? 'Fiche clôturée.' : (res.error ?? 'Erreur.')
                    );
                  },
                })
              }
              onDelete={(s) =>
                setConfirmDialog({
                  title: `Supprimer « ${s.title} » ?`,
                  description: 'Cette action est définitive.',
                  confirmLabel: 'Supprimer',
                  tone: 'danger',
                  onConfirm: async () => {
                    const res = await deleteSheet(s.id);
                    showToast(
                      res.ok
                        ? `Fiche « ${s.title} » supprimée.`
                        : (res.error ?? 'Suppression impossible.')
                    );
                  },
                })
              }
            />
          ))}
        </div>
      )}

      <CreateSheetModal
        open={showSheetModal}
        ownedGroups={managedGroups}
        defaultGroupId={managedGroups[0]?.id ?? ''}
        onClose={() => setShowSheetModal(false)}
        onSubmit={async (data) => {
          const expiresAt =
            data.expiresDays > 0
              ? new Date(
                  Date.now() + data.expiresDays * 24 * 60 * 60 * 1000
                ).toISOString()
              : null;
          const res = await createSheet({
            title: data.title,
            description: data.description,
            visibility: data.visibility,
            groupId: data.groupId,
            currency: data.currency,
            amountType: data.amountType,
            fixedAmount: data.fixedAmount,
            targetAmount: data.targetAmount,
            isMandatory: data.isMandatory,
            expiresAt,
            asDraft: data.asDraft,
            imageUrl: data.imageUrl,
            imageFileId: data.imageFileId,
          });
          if (!res.ok || !res.data) {
            showToast(res.error ?? 'Création impossible.');
            return;
          }
          setShowSheetModal(false);
          showToast(
            res.data.status === 'pending_approval'
              ? `Fiche publique « ${res.data.title} » envoyée en validation Super Admin.`
              : `Fiche « ${res.data.title} » enregistrée.`
          );
        }}
      />

      <EditSheetModal
        sheet={editingSheet}
        onClose={() => setEditingSheet(null)}
        onSave={async (patch) => {
          if (!editingSheet) return;
          const res = await updateSheet(editingSheet.id, patch);
          if (!res.ok) {
            showToast(res.error ?? 'Erreur.');
            return;
          }
          setEditingSheet(null);
          showToast(
            res.data?.resetToPending
              ? 'Fiche publique modifiée : repassée en validation Super Admin.'
              : 'Fiche mise à jour.'
          );
        }}
      />

      <PaymentTrackingModal
        sheet={trackingSheet}
        activeMembers={
          trackingSheet
            ? state.groupMembers.filter(
                (m) =>
                  m.groupId === trackingSheet.groupId && m.status === 'active'
              )
            : []
        }
        users={state.users}
        contributions={state.contributions}
        onClose={() => setTrackingSheet(null)}
      />

      <SheetDetailModal
        sheet={detailSheet}
        groupName={
          detailSheet
            ? (state.groups.find((g) => g.id === detailSheet.groupId)?.name ??
              detailSheet.groupName)
            : undefined
        }
        creator={
          detailSheet
            ? state.users.find((u) => u.id === detailSheet.creatorId)
            : undefined
        }
        wallet={detailSheet ? state.wallets[detailSheet.id] : undefined}
        contribCount={
          detailSheet
            ? state.contributions.filter(
                (c) =>
                  c.sheetId === detailSheet.id &&
                  c.paymentStatus === 'completed'
              ).length
            : 0
        }
        showWalletBreakdown
        onClose={() => setDetailSheet(null)}
        footerActions={
          detailSheet ? (
            <div className="grid grid-cols-2 gap-2.5">
              <ActionButton
                variant="primary"
                size="md"
                onClick={() => {
                  const target = detailSheet;
                  setDetailSheet(null);
                  setTrackingSheet(target);
                }}
              >
                {detailSheet.visibility === 'public'
                  ? 'Suivi soutiens'
                  : 'Suivi paiements'}
              </ActionButton>
              <ActionButton
                variant="secondary"
                size="md"
                onClick={() => {
                  const target = detailSheet;
                  setDetailSheet(null);
                  setEditingSheet(target);
                }}
              >
                <Edit3 className="w-4 h-4" />
                <span>Modifier</span>
              </ActionButton>
            </div>
          ) : undefined
        }
      />

      <ConfirmModal
        dialog={confirmDialog}
        onClose={() => setConfirmDialog(null)}
      />
    </div>
  );
};
