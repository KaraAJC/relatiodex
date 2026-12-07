import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import {
  AirtableRecord,
  createBoard,
  getRelationship,
  listBoardsForRelationship,
  updateRelationship,
} from '../../airtable';
import { navigate } from '../../router';

const NOTE_FIELDS = [
  { key: 'Yucks', label: 'relationship.yucks' },
  { key: 'Yums', label: 'relationship.yums' },
  { key: 'Important dates', label: 'relationship.dates' },
  { key: 'Important people', label: 'relationship.people' },
];

const RelationshipPage = ({ id }: { id: string }): JSX.Element => {
  const { t } = useTranslation();

  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [fields, setFields] = useState<any>({});
  const [boards, setBoards] = useState<AirtableRecord[]>([]);
  const [saving, setSaving] = useState<boolean>(false);
  const [saved, setSaved] = useState<boolean>(false);
  const [creatingBoard, setCreatingBoard] = useState<boolean>(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    Promise.all([getRelationship(id), listBoardsForRelationship(id)])
      .then(([record, boardRecords]) => {
        if (cancelled) {
          return;
        }
        setFields(record.fields || {});
        setBoards(boardRecords);
        setLoading(false);
      })
      .catch((e) => {
        if (!cancelled) {
          setLoadError(String(e.message || e));
          setLoading(false);
        }
      });
    return (): void => {
      cancelled = true;
    };
  }, [id]);

  const save = async (): Promise<void> => {
    setSaving(true);
    try {
      await updateRelationship(id, {
        'Name': fields.Name || '',
        'Yucks': fields.Yucks || '',
        'Yums': fields.Yums || '',
        'Important dates': fields['Important dates'] || '',
        'Important people': fields['Important people'] || '',
      });
      setSaved(true);
      setTimeout((): void => {
        setSaved(false);
      }, 2000);
    } catch (e) {
      setLoadError(String(e.message || e));
    } finally {
      setSaving(false);
    }
  };

  const newBoard = async (): Promise<void> => {
    if (creatingBoard) {
      return;
    }
    setCreatingBoard(true);
    try {
      const record = await createBoard({
        'Board name': fields.Name || '',
        'Relationship': [id],
        'Status': 'Draft',
      });
      navigate(`/board/${record.id}`);
    } catch (e) {
      setLoadError(String(e.message || e));
      setCreatingBoard(false);
    }
  };

  if (loading) {
    return (
      <section className='section'>
        <div className='container content'>
          <p>{t('home.loading')}</p>
        </div>
      </section>
    );
  }

  return (
    <section className='section'>
      <div className='container content'>
        <p>
          <a href='#/'>← {t('nav.back_to_home')}</a>
        </p>

        {loadError && <p className='has-text-danger'>{loadError}</p>}

        <div className='field'>
          <div className='control'>
            <label className='label'>{t('relationship.name')}</label>
            <input
              aria-label={t('relationship.name')}
              className='input is-large'
              type='text'
              placeholder={t('relationship.name')}
              value={fields.Name || ''}
              onChange={(e): void => {
                setFields({ ...fields, Name: e.target.value });
              }}
            ></input>
          </div>
        </div>

        {NOTE_FIELDS.map((noteField) => (
          <div className='field' key={noteField.key}>
            <label className='label'>{t(noteField.label)}</label>
            <div className='control'>
              <textarea
                aria-label={t(noteField.label)}
                className='textarea'
                rows={3}
                value={fields[noteField.key] || ''}
                onChange={(e): void => {
                  setFields({ ...fields, [noteField.key]: e.target.value });
                }}
              ></textarea>
            </div>
          </div>
        ))}

        <div className='field is-grouped'>
          <div className='control'>
            <button
              className='button is-primary'
              disabled={saving}
              onClick={(): void => {
                save();
              }}
            >
              {t('relationship.save')}
            </button>
          </div>
          {saved && <p className='control'>{t('relationship.saved')}</p>}
        </div>

        <h2 className='title is-4'>{t('relationship.boards')}</h2>
        <div className='list'>
          {boards.map((board) => (
            <a
              key={board.id}
              className='list-item'
              href={`#/board/${board.id}`}
            >
              <strong>{board.fields['Board name'] || t('home.unnamed')}</strong>{' '}
              · {board.fields.Status || 'Draft'}
              {board.fields['Start date']
                ? ` · ${board.fields['Start date']}`
                : ''}
            </a>
          ))}
          {boards.length === 0 && <p>{t('relationship.no_boards')}</p>}
        </div>
        <div className='field'>
          <div className='control'>
            <button
              className='button is-link'
              disabled={creatingBoard}
              onClick={(): void => {
                newBoard();
              }}
            >
              {t('relationship.new_board')}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default RelationshipPage;
