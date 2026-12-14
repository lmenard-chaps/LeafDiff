//! Your saved replies on GitHub, read to copy them into LeafDiff's own list (Settings › Saved replies).
//!
//! GitHub gives them over GraphQL (`viewer.savedReplies`); GitLab's "comment templates" aren't read. Nothing is
//! written to the host: the list in LeafDiff is its own from then on.

use serde::Serialize;
use serde_json::{Value, json};

use crate::db::Db;
use crate::error::{AppError, Result};
use crate::forge::{Api, Cache, Kind, token_of};

/// GitHub keeps 100 saved replies at most
const QUERY: &str = "query { viewer { savedReplies(first: 100) { nodes { title body } } } }";

#[derive(Serialize, Debug, PartialEq)]
pub struct Reply {
    pub title: String,
    pub body: String,
}

/// The replies in GitHub's answer, or None when it holds none (a token that may not read them gets null there).
fn replies_of(data: &Value) -> Option<Vec<Reply>> {
    let nodes = data["viewer"]["savedReplies"]["nodes"].as_array()?;
    Some(
        nodes
            .iter()
            .filter_map(|n| Some(Reply { title: n["title"].as_str()?.to_string(), body: n["body"].as_str()?.to_string() }))
            .filter(|r| !r.body.trim().is_empty())
            .collect(),
    )
}

/// The saved replies of the account behind a connector.
#[tauri::command]
pub async fn saved_replies(http: tauri::State<'_, reqwest::Client>, cache: tauri::State<'_, Cache>, db: tauri::State<'_, Db>, connector: String) -> Result<Vec<Reply>> {
    let connector = db.connector(&connector)?.ok_or_else(|| AppError::new("notFound", "This connector was removed"))?;
    if connector.kind != Kind::Github {
        return Err(AppError::invalid("Saved replies are read from GitHub only"));
    }
    let token = token_of(&connector.id)?;
    let api = Api { http: &http, cache: &cache, connector: &connector, token: &token };
    let (data, errors) = crate::github::graphql(&api, QUERY, json!({})).await?;
    replies_of(&data).ok_or_else(|| {
        let why = if errors.is_empty() { "the token may not read them".to_string() } else { errors.join("; ") };
        AppError::new("forge", format!("{} did not give your saved replies: {why}", connector.name))
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_the_replies_and_leaves_out_empty_ones() {
        let data = json!({ "viewer": { "savedReplies": { "nodes": [
            { "title": "Add a test", "body": "Please add a test for this." },
            { "title": "Empty", "body": "  " },
            { "title": "No body" },
        ] } } });
        assert_eq!(replies_of(&data), Some(vec![Reply { title: "Add a test".into(), body: "Please add a test for this.".into() }]));
    }

    #[test]
    fn an_answer_without_the_list_is_not_an_empty_list() {
        assert_eq!(replies_of(&json!({ "viewer": { "savedReplies": null } })), None);
        assert_eq!(replies_of(&Value::Null), None);
        assert_eq!(replies_of(&json!({ "viewer": { "savedReplies": { "nodes": [] } } })), Some(vec![]));
    }
}
