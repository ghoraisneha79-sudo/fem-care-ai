BEGIN;
INSERT INTO health_cycles(user_id,start_date) VALUES ('fixture','2024-02-29');
INSERT INTO health_symptoms(user_id,symptom_code,severity,recorded_on)
 SELECT 'fixture', item.symptom_code, item.severity, item.recorded_on
 FROM jsonb_to_recordset('[{"symptom_code":"fatigue","severity":3,"recorded_on":"2024-02-29"}]'::jsonb)
 AS item(symptom_code text, severity integer, recorded_on date);
INSERT INTO kaggle_analysis_runs(user_id,dataset_name,row_count,summary) VALUES ('fixture','test',1,'{}');
INSERT INTO health_consents(user_id,purpose,granted,policy_version) VALUES ('fixture','ml_analysis',true,'test');
INSERT INTO health_consents(user_id,purpose,granted,policy_version) VALUES ('fixture','ml_analysis',false,'test')
 ON CONFLICT (user_id,purpose) DO UPDATE SET granted=excluded.granted,updated_at=now();
DO $$
BEGIN
 IF (SELECT granted FROM health_consents WHERE user_id='fixture' AND purpose='ml_analysis') IS DISTINCT FROM false THEN
   RAISE EXCEPTION 'Withdrawal failed';
 END IF;
 BEGIN
   INSERT INTO health_cycles(user_id,start_date,end_date) VALUES ('fixture','2024-02-29','2024-02-28');
   RAISE EXCEPTION 'Accepted reversed dates';
 EXCEPTION WHEN check_violation THEN NULL;
 END;
END $$;
ROLLBACK;
